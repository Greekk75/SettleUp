package com.settleup.dto;

import com.settleup.entity.MessageType;
import lombok.Data;
import java.util.UUID;

@Data
public class MessageRequest {
    private UUID conversationId;
    private MessageType messageType;
    private String content;
    private UUID invoiceId;
}
