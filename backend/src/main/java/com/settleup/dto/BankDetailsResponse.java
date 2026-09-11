package com.settleup.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BankDetailsResponse {
    private String accountHolderName;
    private String bankName;
    private String accountNumber; // This will return MASKED XXXXXXXX4321
    private String ifscCode;
    private boolean isVerified;
}
