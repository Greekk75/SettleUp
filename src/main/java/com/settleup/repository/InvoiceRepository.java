package com.settleup.repository;

import com.settleup.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface InvoiceRepository extends JpaRepository<Invoice, UUID> {
    List<Invoice> findBySellerId(UUID sellerId);
    List<Invoice> findByBuyerId(UUID buyerId);
    
    @Query("SELECT i FROM Invoice i WHERE i.seller.id = :sellerId OR i.buyer.id = :buyerId")
    List<Invoice> findBySellerIdOrBuyerId(@Param("sellerId") UUID sellerId, @Param("buyerId") UUID buyerId);
}
