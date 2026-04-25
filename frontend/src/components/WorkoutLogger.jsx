import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

const TEMPLATE_ICONS = {
  'Push Day': '🔥',
  'Pull Day': '🪝',
  'Leg Day': '🦵',
  'Upper Body': '🏋️',
  'Full Body': '⚡',
  'Core & Cardio': '🎯',
}

const MUSCLE_GROUPS = ['Back', 'Chest', 'Legs', 'Shoulders', 'Arms', 'Core']
const SET_TEMPLATES = [
  { label: '3x5', reps: '5' },
  { label: '3x8', reps: '8' },
  { label: '4x10', reps: '10' },
  { label: '5x5', reps: '5' },
]

const INITIAL_EXERCISE_FORM = {
  name: '',
  muscleGroup: '',
  notes: '',
}

async function fetchWorkouts(userId) {
  try {
    const response = await axios.get(`/api/v1/workouts?userId=${userId}`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Unable to load workouts')
  }
}

async function fetchTemplates() {
  try {
    const response = await axios.get('/api/v1/templates')
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Unable to load templates')
  }
}

async function createWorkoutRequest(payload) {
  try {
    const response = await axios.post('/api/v1/workouts', payload)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Failed to create workout')
  }
}

async function addExerciseRequest(workoutId, payload) {
  try {
    const response = await axios.post(`/api/v1/workouts/${workoutId}/exercises`, payload)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Failed to add exercise')
  }
}

async function addSetRequest(exerciseId, payload) {
  try {
    const response = await axios.post(`/api/v1/exercises/${exerciseId}/sets`, payload)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Failed to add set')
  }
}

async function deleteWorkoutRequest(id, userId) {
  try {
    await axios.delete(`/api/v1/workouts/${id}?userId=${userId}`)
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Failed to delete workout')
  }
}

async function fetchSmartPlanRequest(userId) {
  try {
    const response = await axios.get(`/api/v1/ai/workout-plan?userId=${userId}`)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Failed to generate smart plan')
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function getExerciseIcon(muscleGroup) {
  const icons = {
    Back: '🏋️',
    Chest: '💪',
    Legs: '🦵',
    Shoulders: '🔝',
    Arms: '💪',
    Core: '🎯',
  }

  return icons[muscleGroup] || '🏋️'
}

function LoadingTemplates() {
  return (
    <div className="template-grid">
      {[1, 2, 3].map((item) => (
        <div key={item} className="skeleton skeleton-card" />
      ))}
    </div>
  )
}

function ExerciseCard({ exercise, onAddSet, saving }) {
  const [reps, setReps] = useState('')
  const [weight, setWeight] = useState('')
  const [warmup, setWarmup] = useState(false)
  const [localError, setLocalError] = useState('')
  const [restSeconds, setRestSeconds] = useState(0)

  useEffect(() => {
    if (!restSeconds) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setRestSeconds((current) => {
        if (current <= 1) {
          window.clearInterval(timer)
          return 0
        }

        return current - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [restSeconds])

  const handleAddSet = async () => {
    const parsedReps = Number.parseInt(reps, 10)
    const parsedWeight = Number.parseFloat(weight)

    if (!Number.isFinite(parsedReps) || parsedReps < 1 || parsedReps > 100) {
      setLocalError('Reps must be between 1 and 100.')
      return
    }

    if (!Number.isFinite(parsedWeight) || parsedWeight < 0 || parsedWeight > 1000) {
      setLocalError('Weight must be between 0 and 1000 kg.')
      return
    }

    setLocalError('')
    const didSave = await onAddSet(exercise.id, parsedReps, parsedWeight, warmup)

    if (didSave) {
      setReps('')
      setWeight('')
      setWarmup(false)
      setRestSeconds(90)
    }
  }

  return (
    <article className="exercise-card">
      <div className="exercise-card__header">
        <div>
          <div className="icon-label">
            <span aria-hidden="true">{getExerciseIcon(exercise.muscleGroup)}</span>
            <span className="exercise-name">{exercise.name}</span>
          </div>
          <p className="exercise-meta">
            {exercise.muscleGroup || 'Unassigned muscle group'}
            {exercise.notes ? ` · ${exercise.notes}` : ''}
          </p>
        </div>
        <span className="pill">{exercise.sets?.length || 0} sets</span>
      </div>

      {exercise.sets?.length ? (
        <div className="set-list">
          {exercise.sets.map((set) => (
            <div
              key={set.id}
              className={`set-row ${set.isWarmup ? 'set-row--warmup' : 'set-row--working'}`}
            >
              <div>
                <div className="icon-label">
                  <span
                    className={`set-pill ${set.isWarmup ? 'set-pill--warmup' : 'set-pill--working'}`}
                  >
                    {set.isWarmup ? 'Warmup' : 'Working'}
                  </span>
                  <span>Set {set.setIndex}</span>
                </div>
                <p className="set-meta">{set.reps} reps</p>
              </div>
              <strong>{set.weightKg} kg</strong>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-card">
          <div className="empty-emoji">🏋️</div>
          <div className="empty-title">No sets logged yet</div>
          <p className="empty-copy">Use the templates below to move faster through your working sets.</p>
        </div>
      )}

      <div className="field-stack">
        <div>
          <div className="field-label">Set templates</div>
          <div className="template-selector-row">
            {SET_TEMPLATES.map((template) => (
              <button
                key={template.label}
                type="button"
                className="set-template"
                onClick={() => setReps(template.reps)}
              >
                {template.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-grid">
          <label>
            <div className="field-label">Reps</div>
            <input
              className="input"
              type="number"
              min="1"
              max="100"
              placeholder="8"
              value={reps}
              onChange={(event) => setReps(event.target.value)}
            />
          </label>

          <label>
            <div className="field-label">Weight (kg)</div>
            <input
              className="input"
              type="number"
              min="0"
              max="1000"
              step="0.5"
              placeholder="60"
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
            />
          </label>
        </div>

        <label className="icon-label">
          <input
            type="checkbox"
            checked={warmup}
            onChange={(event) => setWarmup(event.target.checked)}
          />
          <span>Mark as warmup set</span>
        </label>

        {restSeconds ? (
          <div className="rest-timer">
            <div>
              <strong>Rest timer</strong>
              <p className="progress-value-copy">{restSeconds}s remaining</p>
            </div>
            <button type="button" className="button button--ghost" onClick={() => setRestSeconds(0)}>
              Dismiss
            </button>
          </div>
        ) : null}

        {localError ? (
          <div className="status-card status-card--error">
            <div className="empty-emoji">!</div>
            <div className="empty-title">Set not saved</div>
            <p className="empty-copy">{localError}</p>
          </div>
        ) : null}

        <button type="button" className="button button--primary" onClick={handleAddSet} disabled={saving}>
          {saving ? 'Saving...' : 'Log set'}
        </button>
      </div>
    </article>
  )
}

export default function WorkoutLogger({ user }) {
  const queryClient = useQueryClient()
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [duration, setDuration] = useState('')
  const [workoutId, setWorkoutId] = useState(null)
  const [exercises, setExercises] = useState([])
  const [exerciseForm, setExerciseForm] = useState(INITIAL_EXERCISE_FORM)
  const [showExerciseNotes, setShowExerciseNotes] = useState(false)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [smartPlan, setSmartPlan] = useState(null)
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false)

  const workoutsQuery = useQuery({
    queryKey: ['workouts', user.id],
    queryFn: () => fetchWorkouts(user.id),
  })

  const templatesQuery = useQuery({
    queryKey: ['templates'],
    queryFn: fetchTemplates,
  })

  const workouts = workoutsQuery.data ?? []
  const templates = templatesQuery.data ?? []
  const latestWorkout = workouts[0]

  const invalidateWorkoutData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['workouts', user.id] }),
      queryClient.invalidateQueries({ queryKey: ['insights', user.id] }),
    ])
  }

  const ensureWorkoutSession = async () => {
    if (workoutId) {
      return workoutId
    }

    if (!date) {
      throw new Error('Choose a workout date before starting.')
    }

    const selectedDate = new Date(`${date}T00:00:00`)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    if (selectedDate > today) {
      throw new Error('Workout date cannot be in the future.')
    }

    const parsedDuration = duration ? Number.parseInt(duration, 10) : null

    if (duration && (!Number.isFinite(parsedDuration) || parsedDuration < 1 || parsedDuration > 600)) {
      throw new Error('Duration must be between 1 and 600 minutes.')
    }

    const payload = {
      userId: user.id,
      date,
      notes,
      durationMins: parsedDuration,
    }

    const createdWorkout = await createWorkoutRequest(payload)
    setWorkoutId(createdWorkout.id)
    setExercises([])
    await invalidateWorkoutData()
    return createdWorkout.id
  }

  const appendExercisesToSession = async (exerciseList) => {
    if (!exerciseList.length) {
      return
    }

    setError('')
    setIsSaving(true)

    try {
      const targetWorkoutId = await ensureWorkoutSession()
      const createdExercises = []

      for (const exercise of exerciseList) {
        const createdExercise = await addExerciseRequest(targetWorkoutId, {
          userId: user.id,
          name: exercise.name,
          muscleGroup: exercise.muscleGroup || '',
          exerciseOrder: exercises.length + createdExercises.length + 1,
          notes: exercise.notes || '',
        })

        createdExercises.push({
          ...createdExercise,
          notes: exercise.notes || '',
          sets: [],
        })
      }

      setExercises((current) => [...current, ...createdExercises])
      setExerciseForm(INITIAL_EXERCISE_FORM)
      setShowExerciseNotes(false)
      await invalidateWorkoutData()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreateEmptySession = async () => {
    setError('')
    setIsSaving(true)

    try {
      await ensureWorkoutSession()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleAddExercise = async () => {
    if (!exerciseForm.name.trim()) {
      setError('Enter an exercise name before adding it.')
      return
    }

    await appendExercisesToSession([exerciseForm])
  }

  const handleApplyTemplate = async (template) => {
    const templateExercises = template.exercises.map((exercise) => ({
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      notes: `Suggested ${exercise.suggestedSets} x ${exercise.suggestedReps}`,
    }))

    await appendExercisesToSession(templateExercises)
  }

  const handleCopyLastWorkout = async () => {
    if (!latestWorkout?.exercises?.length) {
      setError('Log a workout first so there is something to copy.')
      return
    }

    const copiedExercises = latestWorkout.exercises.map((exercise) => ({
      name: exercise.name,
      muscleGroup: exercise.muscleGroup || '',
      notes: exercise.notes || '',
    }))

    await appendExercisesToSession(copiedExercises)
  }

  const handleGenerateSmartPlan = async () => {
    setError('')
    setIsGeneratingPlan(true)

    try {
      const plan = await fetchSmartPlanRequest(user.id)
      setSmartPlan(plan)
    } catch (planError) {
      setError(planError.message)
    } finally {
      setIsGeneratingPlan(false)
    }
  }

  const handleApplySmartPlan = async () => {
    const planExercises = (smartPlan?.exercises || []).map((exercise) => ({
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      notes: `${exercise.sets} sets x ${exercise.reps} reps · ${exercise.restSeconds}s rest`,
    }))

    await appendExercisesToSession(planExercises)
  }

  const handleAddSet = async (exerciseId, reps, weight, isWarmup) => {
    setError('')
    setIsSaving(true)

    try {
      const exercise = exercises.find((item) => item.id === exerciseId)

      const createdSet = await addSetRequest(exerciseId, {
        userId: user.id,
        setIndex: (exercise?.sets?.length || 0) + 1,
        reps,
        weightKg: weight,
        isWarmup,
        restSeconds: 90,
      })

      setExercises((current) =>
        current.map((item) =>
          item.id === exerciseId
            ? { ...item, sets: [...(item.sets || []), createdSet] }
            : item,
        ),
      )

      await invalidateWorkoutData()
      return true
    } catch (saveError) {
      setError(saveError.message)
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteWorkout = async (id) => {
    const confirmed = window.confirm('Delete this workout and all of its exercises and sets?')

    if (!confirmed) {
      return
    }

    setError('')
    setIsSaving(true)

    try {
      await deleteWorkoutRequest(id, user.id)

      if (id === workoutId) {
        setWorkoutId(null)
        setExercises([])
      }

      await invalidateWorkoutData()
    } catch (deleteError) {
      setError(deleteError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleFinishSession = async () => {
    await invalidateWorkoutData()
    setWorkoutId(null)
    setExercises([])
    setNotes('')
    setDuration('')
    setExerciseForm(INITIAL_EXERCISE_FORM)
    setShowExerciseNotes(false)
    setSmartPlan(null)
  }

  const hasQueryError = workoutsQuery.error || templatesQuery.error

  return (
    <div className="stack-lg">
      <section className="logger-grid">
        <article className="panel">
          <p className="section-label">Session setup</p>
          <h2 className="panel-title">{workoutId ? 'Active session' : 'Start a new session'}</h2>
          <p className="panel-copy">
            Set the date, duration, and notes once. Then load a template or add exercises one by one.
          </p>

          <div className="field-stack">
            <div className="field-grid">
              <label>
                <div className="field-label">Date</div>
                <input
                  className="input"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>

              <label>
                <div className="field-label">Duration (mins)</div>
                <input
                  className="input"
                  type="number"
                  min="1"
                  max="600"
                  placeholder="60"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                />
              </label>
            </div>

            <label>
              <div className="field-label">Session notes</div>
              <textarea
                className="textarea"
                placeholder="How did the session feel?"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </label>

            <div className="button-row">
              {!workoutId ? (
                <button
                  type="button"
                  className="button button--primary"
                  onClick={handleCreateEmptySession}
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Start session'}
                </button>
              ) : (
                <button type="button" className="button button--secondary" onClick={handleFinishSession}>
                  Finish session
                </button>
              )}

              <button
                type="button"
                className="button button--secondary"
                onClick={handleCopyLastWorkout}
                disabled={!latestWorkout?.exercises?.length || isSaving}
              >
                Copy last workout
              </button>

              <button
                type="button"
                className="button button--secondary"
                onClick={handleGenerateSmartPlan}
                disabled={isGeneratingPlan || isSaving}
              >
                {isGeneratingPlan ? 'Generating...' : 'Generate smart plan'}
              </button>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="stat-row">
            <div>
              <p className="section-label">Quick add</p>
              <h2 className="panel-title">Workout templates</h2>
            </div>
            <span className="pill">{templates.length || 0} templates</span>
          </div>

          {templatesQuery.isLoading ? (
            <LoadingTemplates />
          ) : templatesQuery.error ? (
            <div className="status-card status-card--error">
              <div className="empty-emoji">!</div>
              <div className="empty-title">Templates unavailable</div>
              <p className="empty-copy">{templatesQuery.error.message}</p>
            </div>
          ) : templates.length === 0 ? (
            <div className="empty-card">
              <div className="empty-emoji">📦</div>
              <div className="empty-title">No templates found</div>
              <p className="empty-copy">The quick add section will populate when template data is available.</p>
            </div>
          ) : (
            <div className="template-grid">
              {templates.map((template) => (
                <article key={template.id} className="template-card">
                  <div className="template-card__header">
                    <div>
                      <div className="template-title">
                        <span className="template-icon" aria-hidden="true">
                          {TEMPLATE_ICONS[template.name] || '🏋️'}
                        </span>{' '}
                        {template.name}
                      </div>
                      <p className="template-description">{template.description}</p>
                    </div>
                    <span className="template-tag">{template.category}</span>
                  </div>

                  <div className="template-exercises">
                    {template.exercises.map((exercise) => (
                      <span key={exercise.name} className="pill">
                        {exercise.name}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => handleApplyTemplate(template)}
                    disabled={isSaving}
                  >
                    Add template
                  </button>
                </article>
              ))}
            </div>
          )}
        </article>
      </section>

      {smartPlan ? (
        <section className="smart-plan-card">
          <div className="smart-plan-card__header">
            <div>
              <p className="section-label">Smart plan</p>
              <h2 className="panel-title">{smartPlan.title}</h2>
              <p className="panel-copy">{smartPlan.rationale}</p>
            </div>
            <span className="pill">{smartPlan.estimatedDurationMins} min</span>
          </div>

          <div className="smart-plan-list">
            {(smartPlan.exercises || []).map((exercise) => (
              <article key={exercise.name} className="smart-plan-exercise">
                <div>
                  <strong>{exercise.name}</strong>
                  <p className="workout-meta">{exercise.muscleGroup}</p>
                </div>
                <span className="pill">{exercise.sets} x {exercise.reps}</span>
              </article>
            ))}
          </div>

          <div className="button-row">
            <button
              type="button"
              className="button button--primary"
              onClick={handleApplySmartPlan}
              disabled={isSaving}
            >
              Add plan to session
            </button>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setSmartPlan(null)}
            >
              Dismiss
            </button>
          </div>
        </section>
      ) : null}

      {error ? (
        <div className="status-card status-card--error">
          <div className="empty-emoji">!</div>
          <div className="empty-title">Logger needs attention</div>
          <p className="empty-copy">{error}</p>
        </div>
      ) : null}

      {hasQueryError && !error ? (
        <div className="status-card status-card--error">
          <div className="empty-emoji">!</div>
          <div className="empty-title">Some logger data did not load</div>
          <p className="empty-copy">{hasQueryError.message}</p>
        </div>
      ) : null}

      <section className="panel">
        <div className="stat-row">
          <div>
            <p className="section-label">Manual add</p>
            <h2 className="panel-title">Add an exercise</h2>
          </div>
          {workoutId ? <span className="pill">Session live for {formatDate(date)}</span> : null}
        </div>

        <div className="field-stack">
          <div className="field-grid">
            <label>
              <div className="field-label">Exercise name</div>
              <input
                className="input"
                placeholder="Bench Press"
                value={exerciseForm.name}
                onChange={(event) =>
                  setExerciseForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </label>

            <label>
              <div className="field-label">Muscle group</div>
              <select
                className="select"
                value={exerciseForm.muscleGroup}
                onChange={(event) =>
                  setExerciseForm((current) => ({ ...current, muscleGroup: event.target.value }))
                }
              >
                <option value="">Select a muscle group</option>
                {MUSCLE_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="toggle-row">
            <p className="muted-copy">Need to capture coaching cues or tempo notes?</p>
            <button
              type="button"
              className="toggle-button"
              onClick={() => setShowExerciseNotes((current) => !current)}
            >
              {showExerciseNotes ? 'Hide notes' : 'Add notes'}
            </button>
          </div>

          {showExerciseNotes ? (
            <label>
              <div className="field-label">Exercise notes</div>
              <textarea
                className="textarea"
                placeholder="Paused reps, tempo cues, or focus points"
                value={exerciseForm.notes}
                onChange={(event) =>
                  setExerciseForm((current) => ({ ...current, notes: event.target.value }))
                }
              />
            </label>
          ) : null}

          <div className="button-row">
            <button type="button" className="button button--primary" onClick={handleAddExercise} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Add exercise'}
            </button>
          </div>
        </div>
      </section>

      <section className="stack-md">
        <div className="stat-row">
          <div>
            <p className="section-label">Current session</p>
            <h2 className="panel-title">
              {workoutId ? `${formatDate(date)} session` : 'No session started yet'}
            </h2>
          </div>
          {workoutId ? <span className="pill">{exercises.length} exercises loaded</span> : null}
        </div>

        {!workoutId ? (
          <div className="empty-card">
            <div className="empty-emoji">📝</div>
            <div className="empty-title">Start a session to begin logging</div>
            <p className="empty-copy">Use a template, copy the last workout, or add an exercise manually.</p>
          </div>
        ) : exercises.length === 0 ? (
          <div className="empty-card">
            <div className="empty-emoji">➕</div>
            <div className="empty-title">Your session is ready</div>
            <p className="empty-copy">Add exercises manually or pull in a full template above.</p>
          </div>
        ) : (
          exercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              onAddSet={handleAddSet}
              saving={isSaving}
            />
          ))
        )}
      </section>

      <section className="panel">
        <p className="section-label">Past workouts</p>
        <h2 className="panel-title">Recent sessions</h2>
        <p className="panel-copy">Delete older entries here if you want to clean up your history.</p>

        {workoutsQuery.isLoading ? (
          <div className="stack-md">
            {[1, 2, 3].map((item) => (
              <div key={item} className="skeleton skeleton-card" />
            ))}
          </div>
        ) : workoutsQuery.error ? (
          <div className="status-card status-card--error">
            <div className="empty-emoji">!</div>
            <div className="empty-title">Past workouts unavailable</div>
            <p className="empty-copy">{workoutsQuery.error.message}</p>
          </div>
        ) : workouts.length === 0 ? (
          <div className="empty-card">
            <div className="empty-emoji">📭</div>
            <div className="empty-title">Nothing to review yet</div>
            <p className="empty-copy">Once you log a workout, your recent sessions will appear here.</p>
          </div>
        ) : (
          <div className="stack-md">
            {workouts.map((workout) => (
              <article key={workout.id} className="workout-row">
                <div className="workout-row__summary">
                  <div>
                    <div className="workout-title">{formatDate(workout.date)}</div>
                    <p className="workout-meta">
                      {workout.exerciseCount} exercise{workout.exerciseCount === 1 ? '' : 's'}
                      {workout.durationMins ? ` · ${workout.durationMins} min` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="button button--danger"
                    onClick={() => handleDeleteWorkout(workout.id)}
                    disabled={isSaving}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
