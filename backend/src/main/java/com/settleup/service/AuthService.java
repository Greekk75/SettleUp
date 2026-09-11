package com.settleup.service;

import com.settleup.dto.AuthResponse;
import com.settleup.dto.LoginRequest;
import com.settleup.dto.RegisterRequest;
import com.settleup.entity.User;
import com.settleup.repository.UserRepository;
import com.settleup.security.JwtUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    public AuthResponse registerUser(RegisterRequest request) {
        User existingUser = userRepository.findByPhone(request.getPhone());
        if (existingUser != null) {
            throw new RuntimeException("Phone number already exists");
        }

        User newUser = new User();
        newUser.setName(request.getName());
        newUser.setPhone(request.getPhone());
        newUser.setEmail(request.getEmail());
        newUser.setPasswordHash(passwordEncoder.encode(request.getPassword()));

        User savedUser = userRepository.save(newUser);

        String token = jwtUtil.generateToken(savedUser.getId(), savedUser.getPhone());

        return new AuthResponse(token, "User registered successfully", savedUser.getId().toString(),
                savedUser.getName(), savedUser.getPhone(), savedUser.getEmail(), savedUser.getBankAccount(),
                savedUser.getIfscCode());
    }

    public AuthResponse loginUser(LoginRequest request) {
        User user = userRepository.findByPhone(request.getPhone());
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Invalid credentials");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getPhone());

        return new AuthResponse(token, "Login successful", user.getId().toString(), user.getName(), user.getPhone(),
                user.getEmail(), user.getBankAccount(), user.getIfscCode());
    }
}
