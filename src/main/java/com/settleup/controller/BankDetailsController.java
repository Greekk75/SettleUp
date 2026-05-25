package com.settleup.controller;

import com.settleup.dto.BankDetailsRequest;
import com.settleup.dto.BankDetailsResponse;
import com.settleup.service.BankDetailsService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/bank-details")
public class BankDetailsController {

    private final BankDetailsService bankDetailsService;

    public BankDetailsController(BankDetailsService bankDetailsService) {
        this.bankDetailsService = bankDetailsService;
    }

    private UUID getAuthenticatedUserId() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UUID) {
            return (UUID) principal;
        }
        throw new RuntimeException("Unauthorized");
    }

    @PostMapping
    public ResponseEntity<?> saveOrUpdateBankDetails(@Valid @RequestBody BankDetailsRequest request) {
        try {
            UUID userId = getAuthenticatedUserId();
            bankDetailsService.saveBankDetails(userId, request);
            return ResponseEntity.ok(Map.of("message", "Bank details securely saved/updated."));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getMyBankDetails() {
        try {
            UUID userId = getAuthenticatedUserId();
            BankDetailsResponse response = bankDetailsService.getMyBankDetails(userId);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping
    public ResponseEntity<?> removeBankDetails() {
        try {
            UUID userId = getAuthenticatedUserId();
            bankDetailsService.deleteBankDetails(userId);
            return ResponseEntity.ok(Map.of("message", "Bank details permanently securely deleted."));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidationExceptions(MethodArgumentNotValidException ex) {
        String errorMessage = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(FieldError::getDefaultMessage)
                .orElse("Validation failed");
        return ResponseEntity.badRequest().body(Map.of("error", errorMessage));
    }
}
