package com.settleup.dto;

import com.settleup.entity.InvoiceStatus;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
public class InvoiceResponse {
    private UUID id;
    private UUID sellerId;
    private String sellerName;
    private UUID buyerId;
    private String buyerName;
    private Double amount;
    private InvoiceStatus status;
    private LocalDate dueDate;
    private String description;
    private String razorpayPaymentLinkId;
    private LocalDateTime createdAt;
}
