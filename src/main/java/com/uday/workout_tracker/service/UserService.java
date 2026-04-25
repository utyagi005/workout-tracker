package com.uday.workout_tracker.service;

import com.uday.workout_tracker.model.User;
import com.uday.workout_tracker.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public User register(String email, String displayName, String password, String goal) {
        String normalizedEmail = normalizeEmail(email);

        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setDisplayName(displayName != null ? displayName.trim() : "");
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setGoal(goal != null ? goal.trim() : null);

        return userRepository.save(user);
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public boolean checkPassword(User user, String rawPassword) {
        if (rawPassword == null) {
            return false;
        }

        return passwordEncoder.matches(rawPassword, user.getPasswordHash());
    }

    private String normalizeEmail(String email) {
        if (email == null || email.trim().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }

        String normalized = email.trim().toLowerCase(Locale.ROOT);

        if (!normalized.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw new IllegalArgumentException("Enter a valid email address");
        }

        return normalized;
    }
}
