package com.uday.workout_tracker.service;

import com.uday.workout_tracker.model.*;
import com.uday.workout_tracker.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InsightsService {

    private final WorkoutRepository workoutRepository;

    // Epley formula: weight * (1 + reps/30)
    public double estimatedOneRepMax(double weight, int reps) {
        if (reps == 1) return weight;
        return weight * (1 + reps / 30.0);
    }

    public Map<String, Object> getSummary(Long userId, int weeks) {
        LocalDate from = LocalDate.now().minusWeeks(weeks);
        List<Workout> workouts = workoutRepository
                .findByUserIdAndWorkoutDateBetweenOrderByWorkoutDateDesc(
                        userId, from, LocalDate.now());

        Map<String, Object> summary = new LinkedHashMap<>();

        // sessions per week
        summary.put("totalSessions", workouts.size());
        summary.put("weeksAnalyzed", weeks);
        summary.put("sessionsPerWeek", Math.round((double) workouts.size() / weeks * 10.0) / 10.0);

        // muscle group frequency
        Map<String, Long> muscleGroupCount = workouts.stream()
                .flatMap(w -> w.getExercises().stream())
                .filter(e -> e.getMuscleGroup() != null)
                .collect(Collectors.groupingBy(Exercise::getMuscleGroup, Collectors.counting()));
        summary.put("muscleGroupFrequency", muscleGroupCount);

        // top exercises by estimated 1RM
        Map<String, Double> best1RM = new LinkedHashMap<>();
        workouts.stream()
                .flatMap(w -> w.getExercises().stream())
                .forEach(exercise -> {
                    exercise.getSets().stream()
                            .filter(s -> !Boolean.TRUE.equals(s.getIsWarmup()))
                            .filter(s -> s.getReps() >= 1 && s.getReps() <= 10)
                            .forEach(s -> {
                                double e1rm = estimatedOneRepMax(s.getWeightKg(), s.getReps());
                                best1RM.merge(exercise.getName(), e1rm, Math::max);
                            });
                });
        summary.put("estimated1RM", best1RM);

        // simple coaching notes
        List<Map<String, String>> notes = new ArrayList<>();
        if (workouts.size() < weeks * 2) {
            notes.add(coachingNote(
                "warning",
                "Consistency",
                "You're averaging less than 2 sessions/week. Try scheduling two repeatable training days first."
            ));
        }
        if (!muscleGroupCount.containsKey("legs") && !muscleGroupCount.containsKey("Legs")) {
            notes.add(coachingNote(
                "warning",
                "Muscle balance",
                "No leg sessions detected. Add a lower-body template to keep your training balanced."
            ));
        }
        if (workouts.size() >= 4) {
            notes.add(coachingNote(
                "positive",
                "Progressive overload",
                "Good consistency. Focus on adding a rep or a small weight increase to one key lift each week."
            ));
        }
        summary.put("coachingNotes", notes);

        return summary;
    }

    private Map<String, String> coachingNote(String type, String title, String message) {
        return Map.of(
            "type", type,
            "title", title,
            "message", message
        );
    }
}
