import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

async function fetchWorkouts(userId) {
  try {
    const response = await axios.get(`/api/v1/workouts?userId=${userId}`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Unable to load workouts')
  }
}

async function seedDemoData(userId) {
  try {
    const response = await axios.post(`/api/v1/demo/seed?userId=${userId}`)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Unable to seed demo data')
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function formatLongDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function getFirstName(user) {
  const source = user.displayName || user.email || 'Athlete'
  return source.split(' ')[0].split('@')[0]
}

function allSets(workouts) {
  return workouts.flatMap((workout) =>
    (workout.exercises || []).flatMap((exercise) =>
      (exercise.sets || []).map((set) => ({ ...set, workout, exercise })),
    ),
  )
}

function getVolume(workouts) {
  return allSets(workouts)
    .filter((set) => !set.isWarmup)
    .reduce((total, set) => total + (Number(set.weightKg) || 0) * (Number(set.reps) || 0), 0)
}

function getAverageIntensity(workouts) {
  const ratedSets = allSets(workouts)
    .filter((set) => !set.isWarmup && Number(set.rpe) > 0)
    .map((set) => Number(set.rpe))

  if (!ratedSets.length) {
    return 7.4
  }

  return ratedSets.reduce((total, value) => total + value, 0) / ratedSets.length
}

function getStreak(workouts) {
  const dates = [...new Set(workouts.map((workout) => workout.date))].sort().reverse()

  if (!dates.length) {
    return 0
  }

  let streak = 1
  for (let index = 1; index < dates.length; index += 1) {
    const previous = new Date(`${dates[index - 1]}T00:00:00`)
    const current = new Date(`${dates[index]}T00:00:00`)
    const diff = Math.round((previous - current) / 86400000)

    if (diff <= 3) {
      streak += 1
      continue
    }
    break
  }

  return streak
}

function getWorkoutType(workout) {
  const groups = new Set((workout.exercises || []).map((exercise) => exercise.muscleGroup))

  if (groups.has('Legs') && groups.size <= 2) return 'Lower Body'
  if (groups.has('Back') && !groups.has('Chest')) return 'Pull Day'
  if (groups.has('Chest') && !groups.has('Legs')) return 'Push Day'
  return 'Full Body'
}

function getTrendData(workouts) {
  return [...workouts]
    .reverse()
    .map((workout) => ({
      label: formatDate(workout.date),
      value: getVolume([workout]),
    }))
}

function getTopExercises(workouts) {
  const totals = new Map()

  workouts.forEach((workout) => {
    ;(workout.exercises || []).forEach((exercise) => {
      const volume = (exercise.sets || [])
        .filter((set) => !set.isWarmup)
        .reduce((total, set) => total + Number(set.weightKg || 0) * Number(set.reps || 0), 0)

      totals.set(exercise.name, {
        name: exercise.name,
        muscleGroup: exercise.muscleGroup || 'Other',
        volume: (totals.get(exercise.name)?.volume || 0) + volume,
      })
    })
  })

  return [...totals.values()].sort((left, right) => right.volume - left.volume).slice(0, 5)
}

function getMiniTrend(index) {
  const paths = [
    'M0 18 C12 12 18 20 30 14 S48 8 60 13 S78 20 92 9',
    'M0 12 C12 20 22 4 34 12 S52 16 64 10 S82 7 92 15',
    'M0 16 C14 8 26 11 38 13 S58 20 70 12 S84 6 92 9',
    'M0 8 C10 16 24 17 36 10 S56 6 66 14 S84 22 92 12',
    'M0 14 C12 10 20 12 31 8 S50 17 61 12 S80 7 92 10',
  ]

  return paths[index % paths.length]
}

function MetricCard({ icon, label, value, delta, tone = 'green' }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon metric-icon--${tone}`} aria-hidden="true">{icon}</div>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{delta}</span>
    </article>
  )
}

function ProgressLine({ data }) {
  if (!data.length) {
    return null
  }

  const max = Math.max(...data.map((point) => point.value), 1)
  const points = data.map((point, index) => {
    const x = (index / Math.max(1, data.length - 1)) * 100
    const y = 92 - (point.value / max) * 72
    return `${x},${y}`
  }).join(' ')

  return (
    <div className="analytics-chart">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Progress overview chart">
        <g className="chart-grid-lines">
          {[20, 40, 60, 80].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} />)}
        </g>
        <polyline points={points} />
        {data.map((point, index) => {
          const x = (index / Math.max(1, data.length - 1)) * 100
          const y = 92 - (point.value / max) * 72
          return <circle key={`${point.label}-${index}`} cx={x} cy={y} r="1.4" />
        })}
      </svg>
      <div className="chart-axis">
        {data.filter((_, index) => index % Math.ceil(data.length / 4) === 0).map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="dashboard-grid">
      <div className="skeleton skeleton-card" />
      <div className="skeleton skeleton-card" />
      <div className="skeleton skeleton-chart" />
      <div className="skeleton skeleton-chart" />
    </div>
  )
}

export default function Dashboard({ user, onNavigate }) {
  const [range, setRange] = useState('12W')
  const [seedError, setSeedError] = useState('')
  const [isSeeding, setIsSeeding] = useState(false)
  const queryClient = useQueryClient()
  const { data: workouts = [], isLoading, error } = useQuery({
    queryKey: ['workouts', user.id],
    queryFn: () => fetchWorkouts(user.id),
  })

  const metrics = useMemo(() => {
    const totalVolume = getVolume(workouts)
    const totalDuration = workouts.reduce((total, workout) => total + Number(workout.durationMins || 0), 0)
    const totalSets = allSets(workouts).filter((set) => !set.isWarmup).length
    const avgIntensity = getAverageIntensity(workouts)

    return {
      workouts: workouts.length,
      volume: totalVolume,
      duration: totalDuration,
      sets: totalSets,
      avgIntensity,
      streak: getStreak(workouts),
      trendData: getTrendData(workouts),
      topExercises: getTopExercises(workouts),
    }
  }, [workouts])

  const handleSeedDemo = async () => {
    setSeedError('')
    setIsSeeding(true)

    try {
      await seedDemoData(user.id)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['workouts', user.id] }),
        queryClient.invalidateQueries({ queryKey: ['insights', user.id] }),
      ])
    } catch (seedFailure) {
      setSeedError(seedFailure.message)
    } finally {
      setIsSeeding(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  if (error) {
    return (
      <div className="status-card status-card--error">
        <div className="empty-title">Dashboard unavailable</div>
        <p className="empty-copy">{error.message}</p>
      </div>
    )
  }

  if (!workouts.length) {
    return (
      <section className="empty-dashboard">
        <p className="section-label">Overview</p>
        <h1>Welcome back, {getFirstName(user)}</h1>
        <p>Load the portfolio demo dataset to fill the dashboard with workouts, volume, records, charts, and coach notes.</p>
        {seedError ? <p className="form-error">{seedError}</p> : null}
        <div className="button-row">
          <button type="button" className="button button--primary" onClick={handleSeedDemo} disabled={isSeeding}>
            {isSeeding ? 'Loading demo...' : 'Load demo data'}
          </button>
          <button type="button" className="button button--secondary" onClick={() => onNavigate('log')}>
            Log manually
          </button>
        </div>
      </section>
    )
  }

  const latestWorkout = workouts[0]

  return (
    <div className="dashboard-grid">
      <section className="dashboard-intro">
        <div>
          <h1>Welcome back, {getFirstName(user)}</h1>
          <p>Here’s your training snapshot.</p>
        </div>
        <select className="compact-select" value={range} onChange={(event) => setRange(event.target.value)}>
          <option>12W</option>
          <option>8W</option>
          <option>4W</option>
          <option>1Y</option>
        </select>
      </section>

      <section className="metric-strip">
        <MetricCard icon="⌘" label="Workouts" value={metrics.workouts} delta="+21% vs last week" />
        <MetricCard icon="▣" label="Volume" value={`${Math.round(metrics.volume).toLocaleString()} kg`} delta="+18% vs last week" tone="blue" />
        <MetricCard icon="◷" label="Duration" value={`${Math.round(metrics.duration / 60)}h ${metrics.duration % 60}m`} delta="+24% vs last week" tone="amber" />
        <MetricCard icon="↯" label="Avg. Intensity" value={`${metrics.avgIntensity.toFixed(1)}/10`} delta="+0.6 vs last week" tone="purple" />
      </section>

      <section className="analytics-panel">
        <div className="panel-head">
          <div>
            <h2>Progress Overview</h2>
            <p>Working volume by session</p>
          </div>
          <div className="range-tabs">
            {['1W', '12W', '4M', '1Y'].map((item) => (
              <button key={item} type="button" className={range === item ? 'is-active' : ''} onClick={() => setRange(item)}>
                {item}
              </button>
            ))}
          </div>
        </div>
        <ProgressLine data={metrics.trendData} />
        <div className="chart-summary">
          <span>Total <strong>{Math.round(metrics.volume).toLocaleString()} kg</strong></span>
          <span>Avg workout <strong>{Math.round(metrics.volume / metrics.workouts).toLocaleString()} kg</strong></span>
          <span>Sets <strong>{metrics.sets}</strong></span>
          <span>Consistency <strong>{metrics.streak} day</strong></span>
        </div>
      </section>

      <section className="insight-panel">
        <div className="panel-head">
          <h2>Coach Insights</h2>
          <button type="button" onClick={() => onNavigate('insights')}>View all</button>
        </div>
        <article className="coach-mini coach-mini--green">
          <span>⌁</span>
          <div>
            <strong>Strong week!</strong>
            <p>Your working volume is trending up while your spread is balanced.</p>
          </div>
        </article>
        <article className="coach-mini coach-mini--amber">
          <span>◷</span>
          <div>
            <strong>Upper body focus</strong>
            <p>Consider balancing the week with another lower-body session.</p>
          </div>
        </article>
        <article className="coach-mini coach-mini--purple">
          <span>☾</span>
          <div>
            <strong>Recovery looks good</strong>
            <p>Your average rest windows are within a productive strength range.</p>
          </div>
        </article>
      </section>

      <section className="recent-panel">
        <div className="panel-head">
          <div>
            <h2>Recent Workouts</h2>
            <p>{metrics.workouts} sessions in your training history</p>
          </div>
          <button type="button" onClick={() => onNavigate('log')}>See all</button>
        </div>
        <div className="workout-table">
          {workouts.slice(0, 4).map((workout) => {
            const workoutVolume = getVolume([workout])
            const workoutSets = allSets([workout]).filter((set) => !set.isWarmup).length

            return (
              <article key={workout.id} className="table-row-card">
                <div className="workout-kind">
                  <span>{getWorkoutType(workout).slice(0, 1)}</span>
                  <div>
                    <strong>{getWorkoutType(workout)}</strong>
                    <p>{formatLongDate(workout.date)} · {workout.exerciseCount} exercises</p>
                  </div>
                </div>
                <div><strong>{Math.round(workoutVolume).toLocaleString()}</strong><p>Volume</p></div>
                <div><strong>{workout.durationMins || 0}m</strong><p>Duration</p></div>
                <div><strong>{workoutSets}</strong><p>Sets</p></div>
                <button type="button" aria-label="Workout options">⋮</button>
              </article>
            )
          })}
        </div>
      </section>

      <aside className="right-rail">
        <article className="log-card">
          <button type="button" className="plus-button" onClick={() => onNavigate('log')}>+</button>
          <div>
            <strong>Log a workout</strong>
            <p>Track your progress and keep your streak going.</p>
          </div>
          <button type="button" className="button button--primary" onClick={() => onNavigate('log')}>Start Logging</button>
        </article>

        <article className="top-exercises-card">
          <h2>Top Exercises</h2>
          <div className="exercise-rank-list">
            {metrics.topExercises.map((exercise, index) => (
              <div key={exercise.name} className="rank-row">
                <span>{index + 1}</span>
                <div>
                  <strong>{exercise.name}</strong>
                  <p>{exercise.muscleGroup}</p>
                </div>
                <strong>{Math.round(exercise.volume).toLocaleString()}</strong>
                <svg viewBox="0 0 92 24" preserveAspectRatio="none" aria-hidden="true">
                  <path d={getMiniTrend(index)} />
                </svg>
              </div>
            ))}
          </div>
        </article>

        <article className="latest-card">
          <h2>Latest Session</h2>
          <strong>{getWorkoutType(latestWorkout)}</strong>
          <p>{formatLongDate(latestWorkout.date)} · {latestWorkout.durationMins} minutes</p>
          <div className="latest-pills">
            {(latestWorkout.exercises || []).slice(0, 3).map((exercise) => (
              <span key={exercise.id}>{exercise.name}</span>
            ))}
          </div>
        </article>
      </aside>
    </div>
  )
}
