package com.uday.workout_tracker.repository;

import com.uday.workout_tracker.model.WorkoutSet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface WorkoutSetRepository extends JpaRepository<WorkoutSet, Long> {
    List<WorkoutSet> findByExerciseId(Long exerciseId);
    List<WorkoutSet> findByExerciseWorkoutUserIdAndExerciseNameIgnoreCase(
        Long userId, String exerciseName
    );
}