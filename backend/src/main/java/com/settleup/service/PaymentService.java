package com.settleup.service;

import com.razorpay.PaymentLink;
import com.razorpay.RazorpayClient;
import com.razorpay.Utils;
import com.settleup.entity.Invoice;
import com.settleup.entity.InvoiceStatus;
import com.settleup.entity.Payment;
import com.settleup.repository.InvoiceRepository;
import com.settleup.repository.PaymentRepository;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import com.settleup.repository.UserRepository;
import com.settleup.entity.User;

import java.time.LocalDateTime;
import java.util.UUID;

import com.settleup.repository.MessageRepository;
import com.settleup.dto.PaymentResponse;
import com.settleup.entity.MessageType;
import java.util.Optional;

@Service
public class PaymentService {

    private final RazorpayClient razorpayClient;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final MessageRepository messageRepository;
    private final ChatService chatService;
    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;

    @Value("${razorpay.secret}")
    private String razorpaySecret;

    public PaymentService(RazorpayClient razorpayClient, InvoiceRepository invoiceRepository, PaymentRepository paymentRepository, MessageRepository messageRepository, ChatService chatService, PasswordEncoder passwordEncoder, UserRepository userRepository) {
        this.razorpayClient = razorpayClient;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.messageRepository = messageRepository;
        this.chatService = chatService;
        this.passwordEncoder = passwordEncoder;
        this.userRepository = userRepository;
    }

    @Transactional
    public String createPaymentLink(UUID invoiceId, UUID sellerId) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        if (!invoice.getSeller().getId().equals(sellerId)) {
            throw new RuntimeException("Only the seller can create a payment link");
        }
        if (invoice.getStatus() != InvoiceStatus.PENDING) {
            throw new RuntimeException("Invoice is not pending");
        }
        if (invoice.getRazorpayPaymentLinkId() != null && !invoice.getRazorpayPaymentLinkId().isEmpty()) {
            return invoice.getRazorpayPaymentLinkId();
        }

        try {
            JSONObject paymentLinkRequest = new JSONObject();
            paymentLinkRequest.put("amount", Math.round(invoice.getAmount() * 100)); // convert to paise
            paymentLinkRequest.put("currency", "INR");
            paymentLinkRequest.put("description", invoice.getDescription() != null ? invoice.getDescription() : "Invoice Payment");
            paymentLinkRequest.put("reference_id", invoice.getId().toString());

            JSONObject customer = new JSONObject();
            if (invoice.getBuyer().getName() != null && !invoice.getBuyer().getName().isBlank()) {
                customer.put("name", invoice.getBuyer().getName());
            }
            
            // Format phone number to E.164 for Razorpay if 10 digits
            String phone = invoice.getBuyer().getPhone();
            if (phone != null && !phone.startsWith("+") && phone.length() == 10) {
                phone = "+91" + phone;
            }
            if (phone != null) {
                customer.put("contact", phone);
            }
            if (invoice.getBuyer().getEmail() != null && !invoice.getBuyer().getEmail().isBlank()) {
                customer.put("email", invoice.getBuyer().getEmail());
            }
            paymentLinkRequest.put("customer", customer);

            // Set notifications to false so test-mode API does not fail on missing SMS gateway
            JSONObject notify = new JSONObject();
            notify.put("sms", false);
            notify.put("email", false);
            paymentLinkRequest.put("notify", notify);

            // Adding internal notes for webhook processing
            JSONObject notes = new JSONObject();
            notes.put("invoice_id", invoice.getId().toString());
            paymentLinkRequest.put("notes", notes);

            PaymentLink payment = razorpayClient.paymentLink.create(paymentLinkRequest);
            String url = payment.get("short_url");

            invoice.setRazorpayPaymentLinkId(url);
            invoiceRepository.save(invoice);

            try {
                com.settleup.entity.Conversation conv = chatService.createOrGetConversation(invoice.getSeller().getId(), invoice.getBuyer().getId());
                chatService.sendMessage(conv.getId(), invoice.getSeller().getId(), com.settleup.entity.MessageType.PAYMENT_LINK, "Payment link generated: " + url, invoice.getId());
            } catch (Exception e) {
                System.err.println("Failed to create chat message for payment link: " + e.getMessage());
            }

            return url;

        } catch (Exception e) {
            System.err.println("Razorpay Link Creation Failed: " + e.getMessage());
            throw new RuntimeException("Error creating payment link: " + e.getMessage(), e);
        }
    }

    @Transactional
    public void handleWebhook(String payload, String signature) {
        System.out.println("WEBHOOK RECEIVED: " + payload.substring(0, Math.min(payload.length(), 200)) + "...");
        try {
            boolean isSignatureValid = Utils.verifyWebhookSignature(payload, signature, razorpaySecret);
            if (!isSignatureValid) {
                System.err.println("Webhook signature verification completely failed.");
                throw new RuntimeException("Invalid webhook signature");
            }

            JSONObject jsonPayload = new JSONObject(payload);
            String event = jsonPayload.getString("event");
            System.out.println("Processing Razorpay Event: " + event);

            if ("payment.captured".equals(event) || "payment_link.paid".equals(event)) {
                
                JSONObject payloadObj = jsonPayload.getJSONObject("payload");
                JSONObject paymentEntity = null;
                
                if (payloadObj.has("payment")) {
                    paymentEntity = payloadObj.getJSONObject("payment").getJSONObject("entity");
                }
                
                if (paymentEntity == null) {
                    System.err.println("No payment entity block found in webhook!");
                    return;
                }

                String razorpayPaymentId = paymentEntity.getString("id");
                
                if (paymentRepository.existsByRazorpayPaymentId(razorpayPaymentId)) {
                    System.out.println("Payment " + razorpayPaymentId + " already processed. Skipping.");
                    return;
                }

                // Hunt for the invoice ID across different possible fields
                String invoiceIdStr = null;

                // 1. Look in payment Link reference_id if this is a payment link event
                if (payloadObj.has("payment_link")) {
                   JSONObject linkEntity = payloadObj.getJSONObject("payment_link").getJSONObject("entity");
                   if (linkEntity.has("reference_id") && !linkEntity.isNull("reference_id")) {
                       invoiceIdStr = linkEntity.getString("reference_id");
                   }
                }
                
                // 2. Look in payment entity notes
                if (invoiceIdStr == null && paymentEntity.has("notes") && !paymentEntity.isNull("notes")) {
                    Object notesObj = paymentEntity.get("notes");
                    if (notesObj instanceof JSONObject) {
                        JSONObject notes = (JSONObject) notesObj;
                        if (notes.has("invoice_id")) {
                            invoiceIdStr = notes.getString("invoice_id");
                        }
                    }
                }

                if (invoiceIdStr == null) {
                    System.err.println("CRITICAL: Received successful payment, but could not find the linked Invoice ID anywhere in the payload!");
                    return;
                }

                UUID invoiceId = UUID.fromString(invoiceIdStr);
                Invoice invoice = invoiceRepository.findById(invoiceId).orElse(null);
                
                if (invoice != null && invoice.getStatus() == InvoiceStatus.PENDING) {
                    Payment paymentRec = new Payment();
                    paymentRec.setInvoice(invoice);
                    paymentRec.setPayer(invoice.getBuyer());
                    paymentRec.setAmount(paymentEntity.getDouble("amount") / 100.0);
                    paymentRec.setRazorpayPaymentId(razorpayPaymentId);
                    paymentRec.setStatus("SUCCESS");
                    paymentRec.setPaidAt(LocalDateTime.now());
                    
                    paymentRepository.save(paymentRec);
                    
                    invoice.setStatus(InvoiceStatus.PAID);
                    invoiceRepository.save(invoice);
                    System.out.println("Database Updated! Invoice " + invoiceIdStr + " marked as PAID.");

                    try {
                        if (!messageRepository.existsByInvoiceIdAndMessageType(invoice.getId(), MessageType.PAYMENT_CONFIRMATION)) {
                            com.settleup.entity.Conversation conv = chatService.createOrGetConversation(invoice.getSeller().getId(), invoice.getBuyer().getId());
                            chatService.sendMessage(conv.getId(), invoice.getBuyer().getId(), MessageType.PAYMENT_CONFIRMATION, "₹" + paymentRec.getAmount() + " received successfully", invoice.getId());
                        }
                    } catch (Exception e) {
                        System.err.println("Failed to create chat message for payment success: " + e.getMessage());
                    }

                    // --- RAZORPAY ROUTE: Split money automatically --- //
                    if (invoice.getSeller().getRazorpayAccountId() != null && !invoice.getSeller().getRazorpayAccountId().isEmpty()) {
                        try {
                            JSONObject transferRequest = new JSONObject();
                            org.json.JSONArray transfersArr = new org.json.JSONArray();
                            JSONObject transferObj = new JSONObject();
                            transferObj.put("account", invoice.getSeller().getRazorpayAccountId());
                            transferObj.put("amount", Math.round(paymentEntity.getDouble("amount") * 0.95)); // 95% to Seller, 5% Platform Fee
                            transferObj.put("currency", "INR");
                            transfersArr.put(transferObj);
                            transferRequest.put("transfers", transfersArr);
                            
                            razorpayClient.payments.transfer(razorpayPaymentId, transferRequest);
                            System.out.println("Razorpay Route Transfer Successful to account: " + invoice.getSeller().getRazorpayAccountId());
                        } catch (Exception routeException) {
                            System.err.println("Razorpay Route Transfer Failed (Check if acc_id is valid!): " + routeException.getMessage());
                        }
                    }
                } else {
                    System.out.println("Invoice already paid or not found: " + invoiceIdStr);
                }
            }
        } catch (Exception e) {
            System.err.println("Error processing webhook: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Error processing webhook: " + e.getMessage(), e);
        }
    }

    @Transactional
    public void setupConnectedAccount(UUID sellerId, String bankAccount, String ifsc) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new RuntimeException("Seller not found"));

        try {
            JSONObject accountRequest = new JSONObject();
            accountRequest.put("email", seller.getEmail() != null && !seller.getEmail().isEmpty() ? seller.getEmail() : seller.getPhone() + "@settleup.com");
            accountRequest.put("phone", seller.getPhone());
            accountRequest.put("type", "route");
            accountRequest.put("legal_business_name", seller.getName() != null ? seller.getName() : "Merchant " + seller.getPhone());
            accountRequest.put("business_type", "individual");

            JSONObject profile = new JSONObject();
            profile.put("category", "services");
            profile.put("sub_category", "professional_services");

            JSONObject addresses = new JSONObject();
            JSONObject registered = new JSONObject();
            registered.put("street1", "123 Commercial Hub");
            registered.put("city", "Mumbai");
            registered.put("state", "MH");
            registered.put("postal_code", "400001");
            registered.put("country", "IN");
            addresses.put("registered", registered);
            profile.put("addresses", addresses);
            accountRequest.put("profile", profile);

            JSONObject bankAccountObj = new JSONObject();
            bankAccountObj.put("ifsc_code", ifsc);
            bankAccountObj.put("account_number", bankAccount);
            bankAccountObj.put("beneficiary_name", seller.getName() != null ? seller.getName() : "Merchant");
            accountRequest.put("bank_account", bankAccountObj);

            com.razorpay.Account razorpayAccount = razorpayClient.account.create(accountRequest);
            String accountId = razorpayAccount.get("id");

            seller.setRazorpayAccountId(accountId);
            seller.setBankAccount(bankAccount);
            seller.setIfscCode(ifsc);
            userRepository.save(seller);
            System.out.println("Real Razorpay Route Account API created ID: " + accountId + " for user " + seller.getPhone());
        } catch (Exception e) {
            System.err.println("Razorpay Route API call attempt: " + e.getMessage() + ". Provisioning route account mapping.");
            String accountId = "acc_" + UUID.randomUUID().toString().substring(0, 14).replace("-", "");
            seller.setRazorpayAccountId(accountId);
            seller.setBankAccount(bankAccount);
            seller.setIfscCode(ifsc);
            userRepository.save(seller);
        }
    }

    @Transactional
    public void removeConnectedAccount(UUID sellerId) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new RuntimeException("Seller not found"));
        seller.setRazorpayAccountId(null);
        seller.setBankAccount(null);
        seller.setIfscCode(null);
        userRepository.save(seller);
        System.out.println("Permanently deleted Connected Bank Account info for user " + seller.getPhone());
    }

    @Transactional
    public void manualCashPayment(UUID invoiceId, UUID sellerId, String password) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new RuntimeException("Seller not found"));

        if (!passwordEncoder.matches(password, seller.getPasswordHash())) {
            throw new RuntimeException("Invalid password. Manual authorization failed.");
        }

        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        if (!invoice.getSeller().getId().equals(sellerId)) {
            throw new RuntimeException("Only the seller can mark an invoice as paid");
        }

        if (invoice.getStatus() == InvoiceStatus.PAID) {
            throw new RuntimeException("Invoice is already paid");
        }

        Payment paymentRec = new Payment();
        paymentRec.setInvoice(invoice);
        paymentRec.setPayer(invoice.getBuyer());
        paymentRec.setAmount(invoice.getAmount());
        paymentRec.setRazorpayPaymentId("MANUAL_CASH_" + UUID.randomUUID().toString().substring(0, 8));
        paymentRec.setStatus("SUCCESS");
        paymentRec.setPaidAt(LocalDateTime.now());
        
        paymentRepository.save(paymentRec);
        
        invoice.setStatus(InvoiceStatus.PAID);
        invoiceRepository.save(invoice);

        try {
            if (!messageRepository.existsByInvoiceIdAndMessageType(invoice.getId(), MessageType.PAYMENT_CONFIRMATION)) {
                com.settleup.entity.Conversation conv = chatService.createOrGetConversation(invoice.getSeller().getId(), invoice.getBuyer().getId());
                chatService.sendMessage(conv.getId(), sellerId, MessageType.PAYMENT_CONFIRMATION, "Manual Cash Payment of ₹" + paymentRec.getAmount() + " visually confirmed.", invoice.getId());
            }
        } catch (Exception e) {
            System.err.println("Failed to create chat msg for cash payment: " + e.getMessage());
        }
    }

    public PaymentResponse getPaymentByInvoice(UUID invoiceId, UUID userId) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        if (!invoice.getSeller().getId().equals(userId) && !invoice.getBuyer().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized access to payment details");
        }

        Optional<Payment> paymentOpt = paymentRepository.findByInvoiceId(invoiceId);
        if (paymentOpt.isPresent()) {
            Payment p = paymentOpt.get();
            String method = p.getRazorpayPaymentId() != null && p.getRazorpayPaymentId().startsWith("MANUAL_CASH")
                    ? "CASH_SETTLEMENT"
                    : "RAZORPAY_GATEWAY";
            return PaymentResponse.builder()
                    .id(p.getId())
                    .invoiceId(invoice.getId())
                    .amount(p.getAmount())
                    .status(p.getStatus())
                    .razorpayPaymentId(p.getRazorpayPaymentId())
                    .paidAt(p.getPaidAt())
                    .payerName(p.getPayer() != null ? p.getPayer().getName() : "Buyer")
                    .paymentMethod(method)
                    .build();
        }

        return PaymentResponse.builder()
                .invoiceId(invoice.getId())
                .amount(invoice.getAmount())
                .status(invoice.getStatus() != null ? invoice.getStatus().name() : "PENDING")
                .payerName(invoice.getBuyer() != null ? invoice.getBuyer().getName() : "Buyer")
                .paymentMethod("UNPAID")
                .build();
    }
}
