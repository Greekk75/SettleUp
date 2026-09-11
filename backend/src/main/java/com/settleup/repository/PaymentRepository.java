package com.settleup.repository;

import com.settleup.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;
import java.util.UUID;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    boolean existsByRazorpayPaymentId(String razorpayPaymentId);
    Optional<Payment> findByInvoiceId(UUID invoiceId);
    List<Payment> findByInvoiceIdOrderByPaidAtDesc(UUID invoiceId);
}
