package com.settleup.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class BankDetailsRequest {

    @NotBlank(message = "Account Holder Name is required")
    private String accountHolderName;

    private String bankName;

    @NotBlank(message = "Account Number is required")
    @Pattern(regexp = "^[0-9]{8,18}$", message = "Account Number must be 8-18 digits")
    private String accountNumber;

    @NotBlank(message = "IFSC Code is required")
    @Pattern(regexp = "^[A-Za-z]{4}0[A-Za-z0-9]{6}$", message = "Invalid IFSC Code format")
    private String ifscCode;
}
