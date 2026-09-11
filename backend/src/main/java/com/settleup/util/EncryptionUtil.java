package com.settleup.util;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import jakarta.annotation.PostConstruct;

@Component
public class EncryptionUtil {

    @Value("${encryption.secret}")
    private String secretKeyString;

    private static SecretKeySpec secretKey;
    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int GCM_TAG_LENGTH = 128;
    private static final int IV_LENGTH_BYTE = 12;

    @PostConstruct
    public void init() {
        if (secretKeyString == null || secretKeyString.isBlank() || secretKeyString.contains("your_encryption_secret")) {
            throw new IllegalStateException("CRITICAL SECURITY ERROR: 'encryption.secret' must be explicitly configured in environment variables!");
        }
        try {
            byte[] key = secretKeyString.getBytes(StandardCharsets.UTF_8);
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            key = sha.digest(key);
            key = Arrays.copyOf(key, 16); // Extract 128-bit AES key derived from SHA-256 hash of secret
            secretKey = new SecretKeySpec(key, "AES");
        } catch (Exception e) {
            throw new RuntimeException("Error initializing encryption key", e);
        }
    }

    public static String encryptData(String plainText) {
        if (plainText == null) return null;
        try {
            byte[] iv = new byte[IV_LENGTH_BYTE];
            new SecureRandom().nextBytes(iv);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.ENCRYPT_MODE, getOrFallbackKey(), parameterSpec);

            byte[] cipherTextBytes = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));
            
            // Prepend IV to ciphertext array: [12-byte IV][Ciphertext + Auth Tag]
            byte[] finalPayload = new byte[iv.length + cipherTextBytes.length];
            System.arraycopy(iv, 0, finalPayload, 0, iv.length);
            System.arraycopy(cipherTextBytes, 0, finalPayload, iv.length, cipherTextBytes.length);

            return Base64.getEncoder().encodeToString(finalPayload);
        } catch (Exception e) {
            throw new RuntimeException("Error while encrypting data with AES/GCM", e);
        }
    }

    public static String decryptData(String cipherText) {
        if (cipherText == null) return null;
        try {
            byte[] decoded = Base64.getDecoder().decode(cipherText);

            if (decoded.length < IV_LENGTH_BYTE) {
                return cipherText;
            }

            // Extract IV from first 12 bytes
            byte[] iv = Arrays.copyOfRange(decoded, 0, IV_LENGTH_BYTE);
            byte[] cipherTextBytes = Arrays.copyOfRange(decoded, IV_LENGTH_BYTE, decoded.length);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            GCMParameterSpec parameterSpec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
            cipher.init(Cipher.DECRYPT_MODE, getOrFallbackKey(), parameterSpec);

            return new String(cipher.doFinal(cipherTextBytes), StandardCharsets.UTF_8);
        } catch (Exception e) {
            // Fallback for legacy ECB or unencrypted text
            try {
                Cipher legacyCipher = Cipher.getInstance("AES/ECB/PKCS5Padding");
                legacyCipher.init(Cipher.DECRYPT_MODE, getOrFallbackKey());
                return new String(legacyCipher.doFinal(Base64.getDecoder().decode(cipherText)), StandardCharsets.UTF_8);
            } catch (Exception legacyEx) {
                return cipherText;
            }
        }
    }

    public String encrypt(String plainText) {
        return encryptData(plainText);
    }

    public String decrypt(String cipherText) {
        return decryptData(cipherText);
    }

    private static SecretKeySpec getOrFallbackKey() {
        if (secretKey == null) {
            throw new IllegalStateException("CRITICAL SECURITY ERROR: EncryptionUtil was not initialized with a valid secret key!");
        }
        return secretKey;
    }
}
