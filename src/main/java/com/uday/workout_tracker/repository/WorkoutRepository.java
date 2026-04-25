package com.uday.workout_tracker.repository;

import com.uday.workout_tracker.model.Workout;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface WorkoutRepository extends JpaRepository<Workout, Long> {
    List<Workout> findByUserIdOrderByWorkoutDateDesc(Long userId);
    List<Workout> findByUserIdAndWorkoutDateBetweenOrderByWorkoutDateDesc(
        Long userId, LocalDate from, LocalDate to
    );
    long countByUserId(Long userId);
}