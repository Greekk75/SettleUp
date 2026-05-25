package com.settleup.dto;

import lombok.Data;
import java.time.LocalDate;
import java.util.UUID;

@Data
public class CreateInvoiceRequest {
    private String buyerPhone;
    private Double amount;
    private LocalDate dueDate;
    private String description;
}
