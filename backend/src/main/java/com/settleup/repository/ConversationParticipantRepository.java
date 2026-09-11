package com.settleup.repository;

import com.settleup.entity.ConversationParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ConversationParticipantRepository extends JpaRepository<ConversationParticipant, UUID> {
    
    boolean existsByConversationIdAndUserId(UUID conversationId, UUID userId);

    @Query("SELECT cp1.conversation.id FROM ConversationParticipant cp1 JOIN ConversationParticipant cp2 ON cp1.conversation.id = cp2.conversation.id WHERE cp1.user.id = :user1Id AND cp2.user.id = :user2Id")
    List<UUID> findCommonConversations(@Param("user1Id") UUID user1Id, @Param("user2Id") UUID user2Id);
    
    List<ConversationParticipant> findByUserId(UUID userId);
    List<ConversationParticipant> findByConversationId(UUID conversationId);
}
