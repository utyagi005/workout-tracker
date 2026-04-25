package com.uday.workout_tracker.model;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "workout_sets")
public class WorkoutSet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(nullable = false)
    private Integer setIndex;

    @Column(nullable = false)
    private Integer reps;

    @Column(nullable = false)
    private Double weightKg;

    @Column
    private Boolean isWarmup = false;

    @Column
    private Integer restSeconds;

    @Column
    private Double rpe;
}