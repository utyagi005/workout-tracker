package com.uday.workout_tracker.controller;

import com.uday.workout_tracker.service.SmartPlanService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"})
public class SmartPlanController {

    private final SmartPlanService smartPlanService;

    @GetMapping("/workout-plan")
    public ResponseEntity<?> getWorkoutPlan(@RequestParam Long userId) {
        try {
            return ResponseEntity.ok(smartPlanService.generatePlan(userId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
