package com.settleup.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private String message;
    private String id;
    private String name;
    private String phone;
    private String email;
    private String bankAccount;
    private String ifscCode;
}
