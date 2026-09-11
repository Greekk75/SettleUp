package com.settleup.service;

import com.settleup.entity.*;
import com.settleup.repository.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.Map;
import java.util.HashMap;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private final ConversationRepository conversationRepository;
    private final ConversationParticipantRepository participantRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final InvoiceRepository invoiceRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatService(ConversationRepository conversationRepository,
                       ConversationParticipantRepository participantRepository,
                       MessageRepository messageRepository,
                       UserRepository userRepository,
                       InvoiceRepository invoiceRepository,
                       SimpMessagingTemplate messagingTemplate) {
        this.conversationRepository = conversationRepository;
        this.participantRepository = participantRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.invoiceRepository = invoiceRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public Conversation createOrGetConversation(UUID user1Id, UUID user2Id) {
        List<UUID> commonConversations = participantRepository.findCommonConversations(user1Id, user2Id);
        
        if (!commonConversations.isEmpty()) {
            return conversationRepository.findById(commonConversations.get(0)).orElseThrow();
        }

        User user1 = userRepository.findById(user1Id).orElseThrow(() -> new RuntimeException("User not found"));
        User user2 = userRepository.findById(user2Id).orElseThrow(() -> new RuntimeException("User not found"));

        Conversation conversation = new Conversation();
        conversation = conversationRepository.save(conversation);

        ConversationParticipant p1 = new ConversationParticipant(conversation, user1);
        ConversationParticipant p2 = new ConversationParticipant(conversation, user2);
        
        participantRepository.save(p1);
        participantRepository.save(p2);

        return conversation;
    }

    @Transactional
    public Message sendMessage(UUID conversationId, UUID senderId, MessageType type, String content, UUID invoiceId) {
        if (!participantRepository.existsByConversationIdAndUserId(conversationId, senderId)) {
            throw new RuntimeException("Sender is not a participant of this conversation");
        }

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new RuntimeException("Conversation not found"));
        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(sender);
        message.setMessageType(type);
        message.setContent(content);

        if (invoiceId != null) {
            Invoice invoice = invoiceRepository.findById(invoiceId)
                    .orElseThrow(() -> new RuntimeException("Invoice not found"));
            message.setInvoice(invoice);
        }

        Message savedMessage = messageRepository.save(message);

        try {
            messagingTemplate.convertAndSend("/topic/conversation/" + conversationId, savedMessage);
        } catch (Exception e) {
            System.err.println("Failed to broadcast WebSocket message: " + e.getMessage());
        }

        return savedMessage;
    }

    public List<Message> getMessages(UUID conversationId, UUID userId) {
        if (!participantRepository.existsByConversationIdAndUserId(conversationId, userId)) {
            throw new RuntimeException("User is not a participant of this conversation");
        }
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId);
    }

    public List<Map<String, Object>> getUserConversations(UUID userId) {
        List<ConversationParticipant> myParticipations = participantRepository.findByUserId(userId);
        return myParticipations.stream().map(myPart -> {
            Conversation conv = myPart.getConversation();
            List<ConversationParticipant> allParts = participantRepository.findByConversationId(conv.getId());
            User otherUser = allParts.stream()
                .map(ConversationParticipant::getUser)
                .filter(u -> !u.getId().equals(userId))
                .findFirst()
                .orElse(null);
            
            Map<String, Object> map = new HashMap<>();
            map.put("id", conv.getId());
            map.put("createdAt", conv.getCreatedAt());
            if (otherUser != null) {
                map.put("targetUserName", otherUser.getName());
                map.put("targetUserPhone", otherUser.getPhone());
                map.put("targetUserId", otherUser.getId());
            }
            return map;
        }).collect(Collectors.toList());
    }
}
