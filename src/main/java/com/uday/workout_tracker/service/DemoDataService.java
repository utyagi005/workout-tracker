package com.uday.workout_tracker.service;

import com.uday.workout_tracker.model.Exercise;
import com.uday.workout_tracker.model.Workout;
import com.uday.workout_tracker.repository.WorkoutRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class DemoDataService {

    private final WorkoutRepository workoutRepository;
    private final WorkoutService workoutService;

    public Map<String, Object> seedDemoData(Long userId) {
        long currentWorkoutCount = workoutRepository.countByUserId(userId);

        if (currentWorkoutCount >= 8) {
            return Map.of(
                "seeded", false,
                "message", "Demo-ready workout history already exists.",
                "workoutCount", currentWorkoutCount
            );
        }

        LocalDate today = LocalDate.now();

        List<DemoWorkout> workouts = List.of(
            new DemoWorkout(today.minusDays(1), "Push Day", 64, List.of(
                new DemoExercise("Bench Press", "Chest", 3, 8, 92.5),
                new DemoExercise("Overhead Press", "Shoulders", 3, 8, 52.5),
                new DemoExercise("Tricep Pushdown", "Arms", 3, 12, 32.5)
            )),
            new DemoWorkout(today.minusDays(3), "Lower Body", 72, List.of(
                new DemoExercise("Squat", "Legs", 4, 6, 112.5),
                new DemoExercise("Romanian Deadlift", "Legs", 3, 8, 102.5),
                new DemoExercise("Walking Lunge", "Legs", 3, 10, 35.0)
            )),
            new DemoWorkout(today.minusDays(5), "Pull Day", 68, List.of(
                new DemoExercise("Deadlift", "Back", 3, 5, 145.0),
                new DemoExercise("Pull-Up", "Back", 4, 8, 0.0),
                new DemoExercise("Barbell Row", "Back", 3, 8, 82.5)
            )),
            new DemoWorkout(today.minusDays(8), "Full Body", 58, List.of(
                new DemoExercise("Front Squat", "Legs", 3, 6, 90.0),
                new DemoExercise("Incline Press", "Chest", 3, 8, 75.0),
                new DemoExercise("Plank", "Core", 3, 45, 0.0)
            )),
            new DemoWorkout(today.minusDays(12), "Upper Body", 61, List.of(
                new DemoExercise("Bench Press", "Chest", 3, 8, 87.5),
                new DemoExercise("Lat Pulldown", "Back", 3, 10, 72.5),
                new DemoExercise("Lateral Raise", "Shoulders", 3, 12, 14.0)
            )),
            new DemoWorkout(today.minusDays(16), "Lower Body", 70, List.of(
                new DemoExercise("Squat", "Legs", 4, 6, 105.0),
                new DemoExercise("Leg Press", "Legs", 3, 10, 190.0),
                new DemoExercise("Calf Raise", "Legs", 3, 12, 80.0)
            )),
            new DemoWorkout(today.minusDays(22), "Pull Day", 66, List.of(
                new DemoExercise("Deadlift", "Back", 3, 5, 137.5),
                new DemoExercise("Seated Row", "Back", 3, 10, 75.0),
                new DemoExercise("Hammer Curl", "Arms", 3, 12, 22.5)
            )),
            new DemoWorkout(today.minusDays(28), "Push Day", 59, List.of(
                new DemoExercise("Bench Press", "Chest", 3, 8, 82.5),
                new DemoExercise("Dumbbell Press", "Chest", 3, 10, 30.0),
                new DemoExercise("Shoulder Press", "Shoulders", 3, 8, 45.0)
            ))
        );

        workouts.forEach(workout -> createWorkout(userId, workout));

        return Map.of(
            "seeded", true,
            "message", "Demo workout history added.",
            "workoutCount", workoutRepository.countByUserId(userId)
        );
    }

    private void createWorkout(Long userId, DemoWorkout demoWorkout) {
        Workout workout = workoutService.createWorkout(
            userId,
            demoWorkout.date(),
            "Demo portfolio data: " + demoWorkout.name(),
            demoWorkout.durationMins()
        );

        int order = 1;
        for (DemoExercise demoExercise : demoWorkout.exercises()) {
            Exercise exercise = workoutService.addExercise(
                userId,
                workout.getId(),
                demoExercise.name(),
                demoExercise.muscleGroup(),
                order,
                "Planned " + demoExercise.sets() + " x " + demoExercise.reps()
            );

            for (int setIndex = 1; setIndex <= demoExercise.sets(); setIndex += 1) {
                double workingWeight = Math.max(0.0, demoExercise.weightKg() - ((demoExercise.sets() - setIndex) * 2.5));
                workoutService.addSet(
                    userId,
                    exercise.getId(),
                    setIndex,
                    demoExercise.reps(),
                    workingWeight,
                    false,
                    90,
                    7.0 + Math.min(2.0, setIndex * 0.5)
                );
            }
            order += 1;
        }
    }

    private record DemoWorkout(LocalDate date, String name, Integer durationMins, List<DemoExercise> exercises) {}

    private record DemoExercise(String name, String muscleGroup, Integer sets, Integer reps, Double weightKg) {}
}
