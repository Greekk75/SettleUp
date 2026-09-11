package com.settleup.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class ConversationRequest {
    private UUID userId;
    private String phone;
}
