package com.uday.workout_tracker.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/templates")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"})
public class TemplateController {

    @GetMapping
    public ResponseEntity<?> getTemplates() {
        return ResponseEntity.ok(List.of(
            Map.of(
                "id", 1,
                "name", "Push Day",
                "category", "Strength",
                "description", "Chest, shoulders, triceps",
                "exercises", List.of(
                    templateExercise("Bench Press", "Chest", 4, 8),
                    templateExercise("Overhead Press", "Shoulders", 3, 10),
                    templateExercise("Tricep Dips", "Arms", 3, 12),
                    templateExercise("Lateral Raise", "Shoulders", 3, 15)
                )
            ),
            Map.of(
                "id", 2,
                "name", "Pull Day",
                "category", "Strength",
                "description", "Back and upper body pulling strength",
                "exercises", List.of(
                    templateExercise("Deadlift", "Back", 4, 5),
                    templateExercise("Barbell Row", "Back", 4, 8),
                    templateExercise("Pull-up", "Back", 3, 8),
                    templateExercise("Face Pull", "Shoulders", 3, 15)
                )
            ),
            Map.of(
                "id", 3,
                "name", "Leg Day",
                "category", "Strength",
                "description", "Squats, hinges, and lower-body volume",
                "exercises", List.of(
                    templateExercise("Squat", "Legs", 4, 6),
                    templateExercise("Romanian Deadlift", "Legs", 3, 8),
                    templateExercise("Leg Press", "Legs", 3, 12),
                    templateExercise("Calf Raise", "Legs", 4, 15)
                )
            ),
            Map.of(
                "id", 4,
                "name", "Upper Body",
                "category", "Hybrid",
                "description", "Balanced push and pull upper-body session",
                "exercises", List.of(
                    templateExercise("Bench Press", "Chest", 4, 8),
                    templateExercise("Barbell Row", "Back", 4, 8),
                    templateExercise("Overhead Press", "Shoulders", 3, 10),
                    templateExercise("Pull-up", "Back", 3, 8)
                )
            ),
            Map.of(
                "id", 5,
                "name", "Full Body",
                "category", "Strength",
                "description", "Big compound lifts across the whole body",
                "exercises", List.of(
                    templateExercise("Squat", "Legs", 4, 6),
                    templateExercise("Bench Press", "Chest", 4, 8),
                    templateExercise("Deadlift", "Back", 3, 5),
                    templateExercise("Overhead Press", "Shoulders", 3, 8)
                )
            ),
            Map.of(
                "id", 6,
                "name", "Core & Cardio",
                "category", "Conditioning",
                "description", "Core-focused work with conditioning finishers",
                "exercises", List.of(
                    templateExercise("Plank", "Core", 3, 60),
                    templateExercise("Dead Bug", "Core", 3, 12),
                    templateExercise("Russian Twist", "Core", 3, 20),
                    templateExercise("Mountain Climbers", "Core", 3, 30)
                )
            )
        ));
    }

    private Map<String, Object> templateExercise(String name, String muscleGroup, int suggestedSets, int suggestedReps) {
        return Map.of(
            "name", name,
            "muscleGroup", muscleGroup,
            "suggestedSets", suggestedSets,
            "suggestedReps", suggestedReps
        );
    }
}
