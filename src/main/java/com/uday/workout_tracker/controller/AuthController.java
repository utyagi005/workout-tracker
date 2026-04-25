package com.uday.workout_tracker.controller;

import com.uday.workout_tracker.model.User;
import com.uday.workout_tracker.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"})
public class AuthController {

    private final UserService userService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        try {
            User user = userService.register(
                body.get("email"),
                body.get("displayName"),
                body.get("password"),
                body.get("goal")
            );
            return ResponseEntity.ok(userPayload(user));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        try {
            User user = userService.findByEmail(body.get("email"));
            if (!userService.checkPassword(user, body.get("password"))) {
                return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
            }
            return ResponseEntity.ok(userPayload(user));
        } catch (RuntimeException e) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }
    }

    private Map<String, Object> userPayload(User user) {
        return Map.of(
            "id", user.getId(),
            "email", user.getEmail(),
            "displayName", user.getDisplayName() != null ? user.getDisplayName().trim() : "",
            "goal", user.getGoal() != null ? user.getGoal() : ""
        );
    }
}
