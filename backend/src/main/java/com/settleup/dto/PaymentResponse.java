package com.settleup.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponse {
    private UUID id;
    private UUID invoiceId;
    private Double amount;
    private String status;
    private String razorpayPaymentId;
    private LocalDateTime paidAt;
    private String payerName;
    private String paymentMethod;
}
