package com.settleup.controller;

import com.settleup.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    private UUID getAuthenticatedUserId() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UUID) {
            return (UUID) principal;
        }
        throw new RuntimeException("Unauthorized");
    }

    @PostMapping("/create-link/{invoiceId}")
    public ResponseEntity<?> createPaymentLink(@PathVariable UUID invoiceId) {
        try {
            UUID sellerId = getAuthenticatedUserId();
            String paymentLink = paymentService.createPaymentLink(invoiceId, sellerId);
            
            return ResponseEntity.ok(Map.of(
                    "invoiceId", invoiceId.toString(),
                    "paymentLink", paymentLink
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{invoiceId}/manual-pay")
    public ResponseEntity<?> manualPayInvoice(@PathVariable UUID invoiceId, @RequestBody Map<String, String> body) {
        try {
            UUID sellerId = getAuthenticatedUserId();
            String password = body.get("password");
            if (password == null || password.trim().isEmpty()) {
                throw new RuntimeException("Password is required for authorization.");
            }
            paymentService.manualCashPayment(invoiceId, sellerId, password);
            return ResponseEntity.ok(Map.of("message", "Payment manually authorized as Cash."));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/invoice/{invoiceId}")
    public ResponseEntity<?> getPaymentDetails(@PathVariable UUID invoiceId) {
        try {
            UUID userId = getAuthenticatedUserId();
            return ResponseEntity.ok(paymentService.getPaymentByInvoice(invoiceId, userId));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/webhook")
    public ResponseEntity<String> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("X-Razorpay-Signature") String signature) {
        try {
            paymentService.handleWebhook(payload, signature);
            return ResponseEntity.ok("OK");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/onboard")
    public ResponseEntity<?> onboardBankDetails(@RequestBody Map<String, String> body) {
        try {
            UUID sellerId = getAuthenticatedUserId();
            String ifsc = body.get("ifsc");
            String bankAccount = body.get("bankAccount");
            if (ifsc == null || bankAccount == null) {
                throw new RuntimeException("Bank Account and IFSC are required.");
            }
            paymentService.setupConnectedAccount(sellerId, bankAccount, ifsc);
            return ResponseEntity.ok(Map.of("message", "Bank account successfully linked for payouts."));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/onboard")
    public ResponseEntity<?> removeBankDetails() {
        try {
            paymentService.removeConnectedAccount(getAuthenticatedUserId());
            return ResponseEntity.ok(Map.of("message", "Bank details permanently deleted."));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
