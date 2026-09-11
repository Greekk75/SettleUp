package com.settleup.service;

import com.settleup.dto.BankDetailsRequest;
import com.settleup.dto.BankDetailsResponse;
import com.settleup.entity.BankDetails;
import com.settleup.entity.User;
import com.settleup.repository.BankDetailsRepository;
import com.settleup.repository.UserRepository;
import com.settleup.util.EncryptionUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
public class BankDetailsService {

    private final BankDetailsRepository bankDetailsRepository;
    private final UserRepository userRepository;
    private final EncryptionUtil encryptionUtil;

    public BankDetailsService(BankDetailsRepository bankDetailsRepository, UserRepository userRepository, EncryptionUtil encryptionUtil) {
        this.bankDetailsRepository = bankDetailsRepository;
        this.userRepository = userRepository;
        this.encryptionUtil = encryptionUtil;
    }

    @Transactional
    public void saveBankDetails(UUID userId, BankDetailsRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String encryptedAccount = encryptionUtil.encrypt(request.getAccountNumber());
        if (encryptedAccount == null) {
            throw new RuntimeException("Failed to mathematically encrypt bank account securely.");
        }

        Optional<BankDetails> existingOpt = bankDetailsRepository.findByUserId(userId);
        
        BankDetails bankDetails;
        if (existingOpt.isPresent()) {
            bankDetails = existingOpt.get();
            bankDetails.setAccountHolderName(request.getAccountHolderName());
            bankDetails.setBankName(request.getBankName());
            bankDetails.setEncryptedAccountNumber(encryptedAccount);
            bankDetails.setIfscCode(request.getIfscCode());
            bankDetails.setVerified(false); // Reset verification if details changed
        } else {
            bankDetails = BankDetails.builder()
                    .user(user)
                    .accountHolderName(request.getAccountHolderName())
                    .bankName(request.getBankName())
                    .encryptedAccountNumber(encryptedAccount)
                    .ifscCode(request.getIfscCode())
                    .isVerified(false)
                    .build();
        }

        bankDetailsRepository.save(bankDetails);
    }

    public BankDetailsResponse getMyBankDetails(UUID userId) {
        BankDetails bankDetails = bankDetailsRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("No bank details found for the user"));

        String rawAccount = getRawAccountNumberInternal(userId);
        String maskedAccount = "XXXXXXXX" + rawAccount.substring(Math.max(0, rawAccount.length() - 4));

        return BankDetailsResponse.builder()
                .accountHolderName(bankDetails.getAccountHolderName())
                .bankName(bankDetails.getBankName())
                .accountNumber(maskedAccount)
                .ifscCode(bankDetails.getIfscCode())
                .isVerified(bankDetails.isVerified())
                .build();
    }

    public String getRawAccountNumberInternal(UUID userId) {
        BankDetails bankDetails = bankDetailsRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("No bank details found for the user"));
        return encryptionUtil.decrypt(bankDetails.getEncryptedAccountNumber());
    }

    @Transactional
    public void deleteBankDetails(UUID userId) {
        BankDetails bankDetails = bankDetailsRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("No bank details found to delete"));
        bankDetailsRepository.delete(bankDetails);
    }
}
