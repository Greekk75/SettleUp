package com.settleup.controller;

import com.settleup.dto.ConversationRequest;
import com.settleup.dto.MessageRequest;
import com.settleup.entity.Conversation;
import com.settleup.entity.Message;
import com.settleup.entity.User;
import com.settleup.repository.UserRepository;
import com.settleup.service.ChatService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/chat")
public class ChatController {

    private final ChatService chatService;
    private final UserRepository userRepository;

    public ChatController(ChatService chatService, UserRepository userRepository) {
        this.chatService = chatService;
        this.userRepository = userRepository;
    }

    private UUID getAuthenticatedUserId() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UUID) {
            return (UUID) principal;
        }
        throw new RuntimeException("Unauthorized");
    }

    @PostMapping("/conversation")
    public ResponseEntity<Map<String, Object>> createOrGetConversation(@RequestBody ConversationRequest request) {
        try {
            UUID currentUser = getAuthenticatedUserId();
            UUID targetUserId = request.getUserId();
            
            if (targetUserId == null && request.getPhone() != null) {
                User targetUser = userRepository.findByPhone(request.getPhone());
                if (targetUser == null) {
                    return ResponseEntity.badRequest().build();
                }
                targetUserId = targetUser.getId();
            }

            Conversation conv = chatService.createOrGetConversation(currentUser, targetUserId);
            
            Map<String, Object> response = new HashMap<>();
            response.put("id", conv.getId());
            response.put("createdAt", conv.getCreatedAt());
            
            User target = userRepository.findById(targetUserId).orElse(null);
            if (target != null) {
                response.put("targetUserName", target.getName());
                response.put("targetUserPhone", target.getPhone());
            }
            
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/message")
    public ResponseEntity<Message> sendMessage(@RequestBody MessageRequest request) {
        try {
            UUID currentUser = getAuthenticatedUserId();
            Message message = chatService.sendMessage(
                    request.getConversationId(),
                    currentUser,
                    request.getMessageType(),
                    request.getContent(),
                    request.getInvoiceId()
            );
            return ResponseEntity.ok(message);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/messages/{conversationId}")
    public ResponseEntity<List<Message>> getMessages(@PathVariable UUID conversationId) {
        try {
            UUID currentUser = getAuthenticatedUserId();
            List<Message> messages = chatService.getMessages(conversationId, currentUser);
            return ResponseEntity.ok(messages);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/conversations")
    public ResponseEntity<List<Map<String, Object>>> getUserConversations() {
        try {
            UUID currentUser = getAuthenticatedUserId();
            List<Map<String, Object>> convs = chatService.getUserConversations(currentUser);
            // sort by createdAt desc
            convs.sort((a,b) -> {
                String dateA = a.get("createdAt").toString();
                String dateB = b.get("createdAt").toString();
                return dateB.compareTo(dateA);
            });
            return ResponseEntity.ok(convs);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
