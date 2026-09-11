package com.settleup.service;

import com.settleup.dto.CreateInvoiceRequest;
import com.settleup.dto.InvoiceResponse;
import com.settleup.entity.Invoice;
import com.settleup.entity.InvoiceStatus;
import com.settleup.entity.User;
import com.settleup.repository.InvoiceRepository;
import com.settleup.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final UserRepository userRepository;
    private final ChatService chatService;
    private final PaymentService paymentService;

    public InvoiceService(InvoiceRepository invoiceRepository, UserRepository userRepository, ChatService chatService, PaymentService paymentService) {
        this.invoiceRepository = invoiceRepository;
        this.userRepository = userRepository;
        this.chatService = chatService;
        this.paymentService = paymentService;
    }

    public InvoiceResponse createInvoice(UUID sellerId, CreateInvoiceRequest request) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new RuntimeException("Seller not found"));
        User buyer = userRepository.findByPhone(request.getBuyerPhone());
        if (buyer == null) {
            throw new RuntimeException("Buyer not found with phone: " + request.getBuyerPhone());
        }

        Invoice invoice = new Invoice();
        invoice.setSeller(seller);
        invoice.setBuyer(buyer);
        invoice.setAmount(request.getAmount());
        invoice.setStatus(InvoiceStatus.PENDING);
        invoice.setDueDate(request.getDueDate());
        invoice.setDescription(request.getDescription());

        Invoice savedInvoice = invoiceRepository.save(invoice);
        
        try {
            com.settleup.entity.Conversation conv = chatService.createOrGetConversation(sellerId, buyer.getId());
            chatService.sendMessage(conv.getId(), sellerId, com.settleup.entity.MessageType.INVOICE, "Invoice ₹" + request.getAmount() + " created", savedInvoice.getId());
        } catch (Exception e) {
            System.err.println("Failed to create chat message for invoice: " + e.getMessage());
        }

        try {
            paymentService.createPaymentLink(savedInvoice.getId(), sellerId);
            savedInvoice = invoiceRepository.findById(savedInvoice.getId()).orElse(savedInvoice);
        } catch (Exception e) {
            System.err.println("Failed to automatically generate payment link: " + e.getMessage());
            e.printStackTrace();
        }

        return mapToResponse(savedInvoice);
    }

    public List<InvoiceResponse> getMyInvoices(UUID userId) {
        List<Invoice> invoices = invoiceRepository.findBySellerIdOrBuyerId(userId, userId);
        return invoices.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public InvoiceResponse getInvoiceById(UUID id, UUID userId) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));

        if (!invoice.getSeller().getId().equals(userId) && !invoice.getBuyer().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized access to invoice");
        }

        return mapToResponse(invoice);
    }

    private InvoiceResponse mapToResponse(Invoice invoice) {
        InvoiceResponse response = new InvoiceResponse();
        response.setId(invoice.getId());
        response.setSellerId(invoice.getSeller().getId());
        response.setSellerName(invoice.getSeller().getName());
        response.setBuyerId(invoice.getBuyer().getId());
        response.setBuyerName(invoice.getBuyer().getName());
        response.setAmount(invoice.getAmount());
        response.setStatus(invoice.getStatus());
        response.setDueDate(invoice.getDueDate());
        response.setDescription(invoice.getDescription());
        response.setRazorpayPaymentLinkId(invoice.getRazorpayPaymentLinkId());
        response.setCreatedAt(invoice.getCreatedAt());
        return response;
    }
}
