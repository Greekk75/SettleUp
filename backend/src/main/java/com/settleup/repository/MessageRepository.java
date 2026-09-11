package com.settleup.repository;

import com.settleup.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

import com.settleup.entity.MessageType;

@Repository
public interface MessageRepository extends JpaRepository<Message, UUID> {
    List<Message> findByConversationIdOrderByCreatedAtAsc(UUID conversationId);
    boolean existsByInvoiceIdAndMessageType(UUID invoiceId, MessageType messageType);
}
