package com.settleup.controller;

import com.settleup.dto.AuthResponse;
import com.settleup.dto.LoginRequest;
import com.settleup.dto.RegisterRequest;
import com.settleup.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        try {
            AuthResponse response = authService.registerUser(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Basic ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Missing or invalid Basic Auth header");
        }

        try {
            // Extract the base64 encoded string from "Basic <base64>"
            String base64Credentials = authHeader.substring("Basic ".length()).trim();
            byte[] credDecoded = Base64.getDecoder().decode(base64Credentials);
            String credentials = new String(credDecoded, StandardCharsets.UTF_8);

            // credentials format is "phone:password"
            String[] values = credentials.split(":", 2);
            if (values.length != 2) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid Basic Auth format");
            }

            // Map it to our LoginRequest
            LoginRequest request = new LoginRequest();
            request.setPhone(values[0]); // Username becomes Phone
            request.setPassword(values[1]);

            AuthResponse response = authService.loginUser(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Failed to parse Basic Auth header");
        }
    }
}
