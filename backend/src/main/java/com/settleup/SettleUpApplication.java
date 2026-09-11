package com.settleup;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.util.Properties;

@SpringBootApplication
public class SettleUpApplication {

    public static void main(String[] args) {
        loadEnv();
        SpringApplication.run(SettleUpApplication.class, args);
    }

    private static void loadEnv() {
        Properties properties = new Properties();
        // 1. Try to load from root directory .env
        File envFile = new File(".env");
        if (envFile.exists()) {
            try (InputStream input = new FileInputStream(envFile)) {
                properties.load(input);
                System.out.println("Loaded environment variables from local .env file.");
            } catch (Exception e) {
                System.err.println("Failed to load local .env file: " + e.getMessage());
            }
        } else {
            // 2. Try to load from classpath .env
            try (InputStream input = SettleUpApplication.class.getClassLoader().getResourceAsStream(".env")) {
                if (input != null) {
                    properties.load(input);
                    System.out.println("Loaded environment variables from classpath .env file.");
                } else {
                    System.out.println("No .env file found in root or classpath. Relying on system environment variables.");
                }
            } catch (Exception e) {
                System.err.println("Failed to load classpath .env file: " + e.getMessage());
            }
        }

        // Apply loaded properties to System properties
        properties.forEach((key, value) -> {
            String strKey = String.valueOf(key).trim();
            String strValue = String.valueOf(value).trim();
            // Don't override existing system properties or OS environment variables
            if (System.getProperty(strKey) == null && System.getenv(strKey) == null) {
                System.setProperty(strKey, strValue);
            }
        });
    }
}
