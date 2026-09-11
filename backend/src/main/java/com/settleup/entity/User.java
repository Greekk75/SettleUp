package com.settleup.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String name;

    @Column(unique = true)
    private String phone;

    private String email;

    private String passwordHash;

    @Column(name = "razorpay_account_id")
    private String razorpayAccountId;

    @Convert(converter = EncryptDataConverter.class)
    @Column(name = "bank_account")
    private String bankAccount;

    @Convert(converter = EncryptDataConverter.class)
    @Column(name = "ifsc_code")
    private String ifscCode;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
