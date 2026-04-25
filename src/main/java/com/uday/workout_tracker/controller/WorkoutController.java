package com.uday.workout_tracker.controller;

import com.uday.workout_tracker.model.Exercise;
import com.uday.workout_tracker.model.Workout;
import com.uday.workout_tracker.model.WorkoutSet;
import com.uday.workout_tracker.service.WorkoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173", "http://127.0.0.1:4173"})
public class WorkoutController {

    private final WorkoutService workoutService;

    @PostMapping("/workouts")
    public ResponseEntity<?> createWorkout(@RequestBody Map<String, Object> body) {
        try {
            Long userId = Long.valueOf(body.get("userId").toString());
            LocalDate date = LocalDate.parse(body.get("date").toString());
            String notes = (String) body.getOrDefault("notes", null);
            Integer duration = body.get("durationMins") != null
                ? Integer.valueOf(body.get("durationMins").toString())
                : null;

            Workout workout = workoutService.createWorkout(userId, date, notes, duration);
            return ResponseEntity.ok(Map.of(
                "id", workout.getId(),
                "date", workout.getWorkoutDate(),
                "notes", workout.getNotes() != null ? workout.getNotes() : "",
                "durationMins", workout.getDurationMins() != null ? workout.getDurationMins() : 0
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/workouts")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getWorkouts(
            @RequestParam Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        try {
            List<Workout> workouts = workoutService.getWorkouts(userId, from, to);
            return ResponseEntity.ok(workouts.stream().map(this::workoutPayload).toList());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/workouts/{id}")
    public ResponseEntity<?> deleteWorkout(
            @PathVariable Long id,
            @RequestParam Long userId) {
        try {
            workoutService.deleteWorkout(userId, id);
            return ResponseEntity.ok(Map.of("message", "Deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/workouts/{workoutId}/exercises")
    public ResponseEntity<?> addExercise(
            @PathVariable Long workoutId,
            @RequestBody Map<String, Object> body) {
        try {
            Long userId = Long.valueOf(body.get("userId").toString());
            Exercise exercise = workoutService.addExercise(
                userId,
                workoutId,
                body.get("name").toString(),
                body.getOrDefault("muscleGroup", "").toString(),
                body.get("exerciseOrder") != null
                    ? Integer.valueOf(body.get("exerciseOrder").toString())
                    : 1,
                body.getOrDefault("notes", "").toString()
            );
            return ResponseEntity.ok(Map.of(
                "id", exercise.getId(),
                "name", exercise.getName(),
                "muscleGroup", exercise.getMuscleGroup() != null ? exercise.getMuscleGroup() : "",
                "exerciseOrder", exercise.getExerciseOrder() != null ? exercise.getExerciseOrder() : 1,
                "notes", exercise.getNotes() != null ? exercise.getNotes() : ""
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/exercises/{exerciseId}")
    public ResponseEntity<?> deleteExercise(
            @PathVariable Long exerciseId,
            @RequestParam Long userId) {
        try {
            workoutService.deleteExercise(userId, exerciseId);
            return ResponseEntity.ok(Map.of("message", "Deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/exercises/{exerciseId}/sets")
    public ResponseEntity<?> addSet(
            @PathVariable Long exerciseId,
            @RequestBody Map<String, Object> body) {
        try {
            Long userId = Long.valueOf(body.get("userId").toString());
            WorkoutSet set = workoutService.addSet(
                userId,
                exerciseId,
                Integer.valueOf(body.get("setIndex").toString()),
                Integer.valueOf(body.get("reps").toString()),
                Double.valueOf(body.get("weightKg").toString()),
                body.get("isWarmup") != null ? (Boolean) body.get("isWarmup") : false,
                body.get("restSeconds") != null
                    ? Integer.valueOf(body.get("restSeconds").toString())
                    : null,
                body.get("rpe") != null
                    ? Double.valueOf(body.get("rpe").toString())
                    : null
            );
            return ResponseEntity.ok(Map.of(
                "id", set.getId(),
                "setIndex", set.getSetIndex(),
                "reps", set.getReps(),
                "weightKg", set.getWeightKg(),
                "isWarmup", set.getIsWarmup()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/sets/{setId}")
    public ResponseEntity<?> deleteSet(
            @PathVariable Long setId,
            @RequestParam Long userId) {
        try {
            workoutService.deleteSet(userId, setId);
            return ResponseEntity.ok(Map.of("message", "Deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    private Map<String, Object> workoutPayload(Workout workout) {
        List<Map<String, Object>> exercises = workout.getExercises() == null
            ? List.of()
            : workout.getExercises().stream()
                .sorted(Comparator.comparingInt(exercise ->
                    exercise.getExerciseOrder() != null ? exercise.getExerciseOrder() : Integer.MAX_VALUE))
                .map(this::exercisePayload)
                .toList();

        return Map.of(
            "id", workout.getId(),
            "date", workout.getWorkoutDate(),
            "notes", workout.getNotes() != null ? workout.getNotes() : "",
            "durationMins", workout.getDurationMins() != null ? workout.getDurationMins() : 0,
            "exerciseCount", exercises.size(),
            "exercises", exercises
        );
    }

    private Map<String, Object> exercisePayload(Exercise exercise) {
        List<Map<String, Object>> sets = exercise.getSets() == null
            ? List.of()
            : exercise.getSets().stream()
                .sorted(Comparator.comparingInt(set ->
                    set.getSetIndex() != null ? set.getSetIndex() : Integer.MAX_VALUE))
                .map(this::setPayload)
                .toList();

        return Map.of(
            "id", exercise.getId(),
            "name", exercise.getName(),
            "muscleGroup", exercise.getMuscleGroup() != null ? exercise.getMuscleGroup() : "",
            "exerciseOrder", exercise.getExerciseOrder() != null ? exercise.getExerciseOrder() : 1,
            "notes", exercise.getNotes() != null ? exercise.getNotes() : "",
            "sets", sets
        );
    }

    private Map<String, Object> setPayload(WorkoutSet set) {
        return Map.of(
            "id", set.getId(),
            "setIndex", set.getSetIndex(),
            "reps", set.getReps(),
            "weightKg", set.getWeightKg(),
            "isWarmup", Boolean.TRUE.equals(set.getIsWarmup()),
            "restSeconds", set.getRestSeconds() != null ? set.getRestSeconds() : 0,
            "rpe", set.getRpe() != null ? set.getRpe() : 0
        );
    }
}
