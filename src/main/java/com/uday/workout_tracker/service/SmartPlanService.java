package com.uday.workout_tracker.service;

import com.uday.workout_tracker.model.Exercise;
import com.uday.workout_tracker.model.Workout;
import com.uday.workout_tracker.repository.UserRepository;
import com.uday.workout_tracker.repository.WorkoutRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SmartPlanService {

    private static final Map<String, List<Map<String, Object>>> PLAN_LIBRARY = Map.of(
        "Legs", List.of(
            exercise("Squat", "Legs", 4, "6-8", 120),
            exercise("Romanian Deadlift", "Legs", 3, "8-10", 90),
            exercise("Leg Press", "Legs", 3, "10-12", 90),
            exercise("Calf Raise", "Legs", 3, "12-15", 60)
        ),
        "Back", List.of(
            exercise("Deadlift", "Back", 3, "4-6", 150),
            exercise("Barbell Row", "Back", 4, "8-10", 90),
            exercise("Pull-up", "Back", 3, "6-10", 90),
            exercise("Face Pull", "Shoulders", 3, "12-15", 60)
        ),
        "Chest", List.of(
            exercise("Bench Press", "Chest", 4, "6-8", 120),
            exercise("Incline Dumbbell Press", "Chest", 3, "8-10", 90),
            exercise("Overhead Press", "Shoulders", 3, "8-10", 90),
            exercise("Tricep Dips", "Arms", 3, "10-12", 60)
        ),
        "Core", List.of(
            exercise("Plank", "Core", 3, "45-60 sec", 45),
            exercise("Dead Bug", "Core", 3, "10-12", 45),
            exercise("Russian Twist", "Core", 3, "16-20", 45),
            exercise("Mountain Climbers", "Core", 3, "30 sec", 45)
        )
    );

    private final WorkoutRepository workoutRepository;
    private final UserRepository userRepository;

    public Map<String, Object> generatePlan(Long userId) {
        userRepository.findById(userId)
            .orElseThrow(() -> new RuntimeException("User not found"));

        LocalDate today = LocalDate.now();
        List<Workout> recentWorkouts = workoutRepository
            .findByUserIdAndWorkoutDateBetweenOrderByWorkoutDateDesc(userId, today.minusWeeks(4), today);

        Map<String, Long> muscleCounts = muscleCounts(recentWorkouts);
        String focus = chooseFocus(muscleCounts);

        Map<String, Object> plan = new LinkedHashMap<>();
        plan.put("title", focus + " Strength Builder");
        plan.put("focus", focus);
        plan.put("source", "local-smart-plan");
        plan.put("estimatedDurationMins", focus.equals("Core") ? 35 : 55);
        plan.put("rationale", "Generated from your recent training history, prioritizing under-trained muscle groups and balanced weekly volume.");
        plan.put("exercises", PLAN_LIBRARY.get(focus));
        return plan;
    }

    private Map<String, Long> muscleCounts(List<Workout> workouts) {
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("Legs", 0L);
        counts.put("Back", 0L);
        counts.put("Chest", 0L);
        counts.put("Core", 0L);

        workouts.forEach(workout ->
            (workout.getExercises() == null ? List.<Exercise>of() : workout.getExercises())
                .forEach(exercise -> {
                    String muscle = normalizeMuscleGroup(exercise.getMuscleGroup());
                    if (counts.containsKey(muscle)) {
                        counts.put(muscle, counts.get(muscle) + 1);
                    }
                })
        );

        return counts;
    }

    private String chooseFocus(Map<String, Long> counts) {
        return counts.entrySet().stream()
            .min(Map.Entry.comparingByValue())
            .map(Map.Entry::getKey)
            .orElse("Legs");
    }

    private String normalizeMuscleGroup(String muscleGroup) {
        if (muscleGroup == null || muscleGroup.isBlank()) {
            return "Core";
        }

        String normalized = muscleGroup.trim().toLowerCase();

        if (normalized.equals("legs")) {
            return "Legs";
        }

        if (normalized.equals("back")) {
            return "Back";
        }

        if (normalized.equals("chest") || normalized.equals("shoulders") || normalized.equals("arms")) {
            return "Chest";
        }

        return "Core";
    }

    private static Map<String, Object> exercise(String name, String muscleGroup, int sets, String reps, int restSeconds) {
        return Map.of(
            "name", name,
            "muscleGroup", muscleGroup,
            "sets", sets,
            "reps", reps,
            "restSeconds", restSeconds
        );
    }
}
