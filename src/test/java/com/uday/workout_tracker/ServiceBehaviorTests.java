package com.uday.workout_tracker;

import com.uday.workout_tracker.model.Exercise;
import com.uday.workout_tracker.model.User;
import com.uday.workout_tracker.model.Workout;
import com.uday.workout_tracker.repository.ExerciseRepository;
import com.uday.workout_tracker.service.InsightsService;
import com.uday.workout_tracker.service.SmartPlanService;
import com.uday.workout_tracker.service.UserService;
import com.uday.workout_tracker.service.WorkoutService;
import com.uday.workout_tracker.service.DemoDataService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:sqlite:file:service-behavior-tests?mode=memory&cache=shared",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.jpa.show-sql=false"
})
class ServiceBehaviorTests {

    @Autowired
    private UserService userService;

    @Autowired
    private WorkoutService workoutService;

    @Autowired
    private InsightsService insightsService;

    @Autowired
    private SmartPlanService smartPlanService;

    @Autowired
    private DemoDataService demoDataService;

    @Autowired
    private ExerciseRepository exerciseRepository;

    @Test
    void registerRejectsBlankEmailAndShortPassword() {
        assertThatThrownBy(() -> userService.register(" ", "Alex", "secret123", "Build strength"))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("Email is required");

        assertThatThrownBy(() -> userService.register("alex@example.com", "Alex", "short", "Build strength"))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("Password must be at least 8 characters");
    }

    @Test
    void addSetRejectsInvalidTrainingNumbers() {
        User user = userService.register("numbers@example.com", "Numbers", "secret123", "Build strength");
        Workout workout = workoutService.createWorkout(user.getId(), LocalDate.now(), "", 45);
        Exercise exercise = workoutService.addExercise(user.getId(), workout.getId(), "Bench Press", "Chest", 1, "");

        assertThatThrownBy(() ->
            workoutService.addSet(user.getId(), exercise.getId(), 1, 0, 60.0, false, 90, null)
        )
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("Reps must be between 1 and 100");

        assertThatThrownBy(() ->
            workoutService.addSet(user.getId(), exercise.getId(), 1, 8, -5.0, false, 90, null)
        )
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("Weight must be between 0 and 1000 kg");
    }

    @Test
    void insightsReturnTypedCoachingNotesForFrontendBadges() {
        User user = userService.register("insights@example.com", "Insight", "secret123", "Stay consistent");
        Workout workout = workoutService.createWorkout(user.getId(), LocalDate.now(), "", 50);
        Exercise exercise = workoutService.addExercise(user.getId(), workout.getId(), "Squat", "Legs", 1, "");
        workoutService.addSet(user.getId(), exercise.getId(), 1, 5, 100.0, false, 90, null);

        Map<String, Object> summary = insightsService.getSummary(user.getId(), 8);

        assertThat(summary.get("coachingNotes"))
            .asList()
            .allSatisfy(note -> assertThat(note).isInstanceOf(Map.class));

        @SuppressWarnings("unchecked")
        List<Map<String, String>> notes = (List<Map<String, String>>) summary.get("coachingNotes");

        assertThat(notes)
            .extracting(note -> note.get("type"))
            .contains("warning");
        assertThat(notes)
            .extracting(note -> note.get("message"))
            .allSatisfy(message -> assertThat(message).isNotBlank());
    }

    @Test
    void smartPlanPrioritizesMuscleGroupsMissingFromRecentTraining() {
        User user = userService.register("plans@example.com", "Planner", "secret123", "Build balanced strength");
        Workout workout = workoutService.createWorkout(user.getId(), LocalDate.now(), "", 50);
        Exercise exercise = workoutService.addExercise(user.getId(), workout.getId(), "Bench Press", "Chest", 1, "");
        workoutService.addSet(user.getId(), exercise.getId(), 1, 8, 80.0, false, 90, null);

        Map<String, Object> plan = smartPlanService.generatePlan(user.getId());

        assertThat(plan)
            .containsEntry("focus", "Legs");
        assertThat(plan.get("exercises"))
            .asList()
            .anySatisfy(item -> assertThat(((Map<?, ?>) item).get("muscleGroup")).isEqualTo("Legs"));
        assertThat(plan.get("rationale").toString())
            .contains("recent training history");
    }

    @Test
    @Transactional
    void demoDataSeedsRichWorkoutHistoryForPortfolioScreenshots() {
        User user = userService.register("demo-seed@example.com", "Demo", "secret123", "Build balanced strength");
        long exerciseCountBefore = exerciseRepository.count();

        Map<String, Object> result = demoDataService.seedDemoData(user.getId());
        List<Workout> workouts = workoutService.getWorkouts(user.getId(), null, null);

        assertThat(result)
            .containsEntry("seeded", true);
        assertThat(workouts)
            .hasSizeGreaterThanOrEqualTo(8);

        assertThat(exerciseRepository.count() - exerciseCountBefore)
            .isGreaterThanOrEqualTo(20);
    }
}
