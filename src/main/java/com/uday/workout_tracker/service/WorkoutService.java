package com.uday.workout_tracker.service;

import com.uday.workout_tracker.model.*;
import com.uday.workout_tracker.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class WorkoutService {

    private final WorkoutRepository workoutRepository;
    private final ExerciseRepository exerciseRepository;
    private final WorkoutSetRepository workoutSetRepository;
    private final UserRepository userRepository;

    public Workout createWorkout(Long userId, LocalDate date, String notes, Integer durationMins) {
        if (date == null) {
            throw new IllegalArgumentException("Workout date is required");
        }

        if (date.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Workout date cannot be in the future");
        }

        if (durationMins != null && (durationMins < 1 || durationMins > 600)) {
            throw new IllegalArgumentException("Duration must be between 1 and 600 minutes");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Workout workout = new Workout();
        workout.setUser(user);
        workout.setWorkoutDate(date);
        workout.setNotes(notes);
        workout.setDurationMins(durationMins);

        return workoutRepository.save(workout);
    }

    @Transactional(readOnly = true)
    public List<Workout> getWorkouts(Long userId, LocalDate from, LocalDate to) {
        if (from != null && to != null) {
            if (from.isAfter(to)) {
                throw new IllegalArgumentException("From date must be before to date");
            }

            return workoutRepository
                .findByUserIdAndWorkoutDateBetweenOrderByWorkoutDateDesc(userId, from, to);
        }
        return workoutRepository.findByUserIdOrderByWorkoutDateDesc(userId);
    }

    @Transactional(readOnly = true)
    public Workout getWorkout(Long userId, Long workoutId) {
        Workout workout = workoutRepository.findById(workoutId)
                .orElseThrow(() -> new RuntimeException("Workout not found"));

        if (!workout.getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }
        return workout;
    }

    public void deleteWorkout(Long userId, Long workoutId) {
        Workout workout = getWorkout(userId, workoutId);
        workoutRepository.delete(workout);
    }

    public Exercise addExercise(Long userId, Long workoutId, String name,
                                 String muscleGroup, Integer order, String notes) {
        if (name == null || name.trim().isBlank()) {
            throw new IllegalArgumentException("Exercise name is required");
        }

        if (order == null || order < 1 || order > 200) {
            throw new IllegalArgumentException("Exercise order must be between 1 and 200");
        }

        Workout workout = getWorkout(userId, workoutId);

        Exercise exercise = new Exercise();
        exercise.setWorkout(workout);
        exercise.setName(name.trim());
        exercise.setMuscleGroup(muscleGroup != null ? muscleGroup.trim() : "");
        exercise.setExerciseOrder(order);
        exercise.setNotes(notes != null ? notes.trim() : "");

        return exerciseRepository.save(exercise);
    }

    @Transactional(readOnly = true)
    public Exercise getExercise(Long userId, Long exerciseId) {
        Exercise exercise = exerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new RuntimeException("Exercise not found"));

        if (!exercise.getWorkout().getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }
        return exercise;
    }

    public void deleteExercise(Long userId, Long exerciseId) {
        Exercise exercise = getExercise(userId, exerciseId);
        exerciseRepository.delete(exercise);
    }

    public WorkoutSet addSet(Long userId, Long exerciseId, Integer setIndex,
                              Integer reps, Double weightKg, Boolean isWarmup,
                              Integer restSeconds, Double rpe) {
        if (setIndex == null || setIndex < 1 || setIndex > 100) {
            throw new IllegalArgumentException("Set index must be between 1 and 100");
        }

        if (reps == null || reps < 1 || reps > 100) {
            throw new IllegalArgumentException("Reps must be between 1 and 100");
        }

        if (weightKg == null || weightKg < 0 || weightKg > 1000) {
            throw new IllegalArgumentException("Weight must be between 0 and 1000 kg");
        }

        if (restSeconds != null && (restSeconds < 0 || restSeconds > 3600)) {
            throw new IllegalArgumentException("Rest time must be between 0 and 3600 seconds");
        }

        if (rpe != null && (rpe < 1 || rpe > 10)) {
            throw new IllegalArgumentException("RPE must be between 1 and 10");
        }

        Exercise exercise = getExercise(userId, exerciseId);

        WorkoutSet set = new WorkoutSet();
        set.setExercise(exercise);
        set.setSetIndex(setIndex);
        set.setReps(reps);
        set.setWeightKg(weightKg);
        set.setIsWarmup(isWarmup != null ? isWarmup : false);
        set.setRestSeconds(restSeconds);
        set.setRpe(rpe);

        return workoutSetRepository.save(set);
    }

    public void deleteSet(Long userId, Long setId) {
        WorkoutSet set = workoutSetRepository.findById(setId)
                .orElseThrow(() -> new RuntimeException("Set not found"));

        if (!set.getExercise().getWorkout().getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized");
        }
        workoutSetRepository.delete(set);
    }
}
