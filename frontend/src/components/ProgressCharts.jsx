import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const DATE_RANGE_OPTIONS = [
  { label: '4 weeks', value: '4' },
  { label: '8 weeks', value: '8' },
  { label: '12 weeks', value: '12' },
  { label: 'All time', value: 'all' },
]

async function fetchWorkouts(userId) {
  try {
    const response = await axios.get(`/api/v1/workouts?userId=${userId}`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Unable to load progress data')
  }
}

function formatShortDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function estimatedOneRepMax(weight, reps) {
  if (!weight || !reps) {
    return 0
  }

  if (reps === 1) {
    return weight
  }

  return weight * (1 + reps / 30)
}

function filterWorkoutsByRange(workouts, range) {
  if (range === 'all') {
    return [...workouts].reverse()
  }

  const weeks = Number.parseInt(range, 10)
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - weeks * 7)

  return workouts
    .filter((workout) => new Date(`${workout.date}T00:00:00`) >= cutoff)
    .reverse()
}

function getExerciseOptions(workouts) {
  return [...new Set(
    workouts.flatMap((workout) =>
      (workout.exercises || []).map((exercise) => exercise.name),
    ),
  )].sort()
}

function getDefaultExercise(workouts, exerciseOptions) {
  const exerciseWithSets = workouts
    .flatMap((workout) => workout.exercises || [])
    .find((exercise) => (exercise.sets || []).some((set) => !set.isWarmup))

  return exerciseWithSets?.name || exerciseOptions[0] || ''
}

function getLineData(workouts, exerciseName) {
  return workouts.flatMap((workout) => {
    const relatedSets = (workout.exercises || [])
      .filter((exercise) => exercise.name === exerciseName)
      .flatMap((exercise) =>
        (exercise.sets || [])
          .filter((set) => !set.isWarmup)
          .map((set) => ({
            date: workout.date,
            fullDate: workout.date,
            label: formatShortDate(workout.date),
            weight: Number(set.weightKg) || 0,
            reps: Number(set.reps) || 0,
            estimated1RM: Number(estimatedOneRepMax(Number(set.weightKg) || 0, Number(set.reps) || 0).toFixed(1)),
          })),
      )

    if (!relatedSets.length) {
      return []
    }

    const bestSet = relatedSets.reduce((best, current) =>
      current.estimated1RM > best.estimated1RM ? current : best,
    )

    return [bestSet]
  })
}

function getMuscleChartData(workouts) {
  const counts = new Map()

  workouts.forEach((workout) => {
    ;(workout.exercises || []).forEach((exercise) => {
      const key = exercise.muscleGroup || 'Other'
      counts.set(key, (counts.get(key) || 0) + 1)
    })
  })

  return [...counts.entries()].map(([name, count]) => ({ name, count }))
}

function getPersonalRecords(workouts) {
  const records = new Map()

  workouts.forEach((workout) => {
    ;(workout.exercises || []).forEach((exercise) => {
      ;(exercise.sets || []).forEach((set) => {
        if (set.isWarmup) {
          return
        }

        const existing = records.get(exercise.name)

        if (!existing || Number(set.weightKg) > existing.weightKg) {
          records.set(exercise.name, {
            name: exercise.name,
            weightKg: Number(set.weightKg) || 0,
            reps: Number(set.reps) || 0,
            estimated1RM: Number(estimatedOneRepMax(Number(set.weightKg) || 0, Number(set.reps) || 0).toFixed(1)),
            date: workout.date,
          })
        }
      })
    })
  })

  return [...records.values()].sort((left, right) => right.weightKg - left.weightKg)
}

function ExerciseTooltip({ active, payload }) {
  if (!active || !payload?.length) {
    return null
  }

  const point = payload[0].payload

  return (
    <div className="tooltip-card">
      <p className="tooltip-title">{formatDate(point.fullDate)}</p>
      <p>Weight: {point.weight} kg</p>
      <p>Reps: {point.reps}</p>
      <p>Estimated 1RM: {point.estimated1RM} kg</p>
    </div>
  )
}

function ChartSkeleton() {
  return (
    <div className="stack-lg">
      <div className="skeleton skeleton-chart" />
      <div className="skeleton skeleton-chart" />
      <div className="skeleton skeleton-chart" />
    </div>
  )
}

export default function ProgressCharts({ user }) {
  const [selectedExercise, setSelectedExercise] = useState('')
  const [dateRange, setDateRange] = useState('8')
  const { data: workouts = [], isLoading, error } = useQuery({
    queryKey: ['workouts', user.id],
    queryFn: () => fetchWorkouts(user.id),
  })

  const exerciseOptions = getExerciseOptions(workouts)
  const effectiveExercise = exerciseOptions.includes(selectedExercise)
    ? selectedExercise
    : getDefaultExercise(workouts, exerciseOptions)

  if (isLoading) {
    return <ChartSkeleton />
  }

  if (error) {
    return (
      <div className="status-card status-card--error">
        <div className="empty-emoji">!</div>
        <div className="empty-title">Progress charts unavailable</div>
        <p className="empty-copy">{error.message}</p>
      </div>
    )
  }

  if (!workouts.length) {
    return (
      <div className="empty-card">
        <div className="empty-emoji">📉</div>
        <div className="empty-title">No chart data yet</div>
        <p className="empty-copy">Log a few workouts and your exercise trends will start appearing here.</p>
      </div>
    )
  }

  const visibleWorkouts = filterWorkoutsByRange(workouts, dateRange)
  const lineData = getLineData(visibleWorkouts, effectiveExercise)
  const muscleData = getMuscleChartData(visibleWorkouts)
  const personalRecords = getPersonalRecords(workouts)

  return (
    <div className="stack-lg">
      <section className="chart-card">
        <div className="chart-header">
          <div>
            <p className="section-label">Exercise trend</p>
            <h2 className="chart-title">Line chart by exercise</h2>
          </div>

          <div className="action-row">
            <label>
              <div className="field-label">Exercise</div>
              <select
                className="select"
                value={effectiveExercise}
                onChange={(event) => setSelectedExercise(event.target.value)}
              >
                {exerciseOptions.map((exerciseName) => (
                  <option key={exerciseName} value={exerciseName}>
                    {exerciseName}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="chip-row">
          {DATE_RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`range-chip ${dateRange === option.value ? 'is-active' : ''}`}
              onClick={() => setDateRange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        {lineData.length === 0 ? (
          <div className="chart-empty">
            <div>
              <div className="chart-empty-emoji">🪶</div>
              <div className="empty-title">No sets found for this filter</div>
              <p className="chart-empty-copy">Try another exercise or expand the date range to reveal more sessions.</p>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={lineData}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#555', fontSize: 11 }} />
              <YAxis tick={{ fill: '#555', fontSize: 11 }} />
              <Tooltip content={<ExerciseTooltip />} />
              <Line
                type="monotone"
                dataKey="weight"
                stroke="#34d399"
                strokeWidth={3}
                dot={{ r: 4, fill: '#34d399' }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </section>

      <section className="chart-card">
        <div className="chart-header">
          <div>
            <p className="section-label">Muscle distribution</p>
            <h2 className="chart-title">Workload by muscle group</h2>
          </div>
        </div>

        {muscleData.length === 0 ? (
          <div className="chart-empty">
            <div>
              <div className="chart-empty-emoji">🧩</div>
              <div className="empty-title">No muscle data for this range</div>
              <p className="chart-empty-copy">Add muscle groups to your exercises and this chart will fill in.</p>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={muscleData}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#555', fontSize: 11 }} />
              <YAxis tick={{ fill: '#555', fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#7c3aed" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </section>

      <section className="chart-card">
        <div className="chart-header">
          <div>
            <p className="section-label">Personal records</p>
            <h2 className="chart-title">Best weight per exercise</h2>
          </div>
        </div>

        {personalRecords.length === 0 ? (
          <div className="empty-card">
            <div className="empty-emoji">🏅</div>
            <div className="empty-title">No personal records yet</div>
            <p className="empty-copy">Record working sets and your heaviest lifts will show up here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Exercise</th>
                  <th>Best weight</th>
                  <th>Reps</th>
                  <th>Estimated 1RM</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {personalRecords.map((record) => (
                  <tr key={record.name}>
                    <td>{record.name}</td>
                    <td>{record.weightKg} kg</td>
                    <td>{record.reps}</td>
                    <td>{record.estimated1RM} kg</td>
                    <td>{formatDate(record.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
