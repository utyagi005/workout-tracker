import { useQuery } from '@tanstack/react-query'
import axios from 'axios'

async function fetchWorkouts(userId) {
  try {
    const response = await axios.get(`/api/v1/workouts?userId=${userId}`)
    return Array.isArray(response.data) ? response.data : []
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Unable to load workouts')
  }
}

async function fetchInsights(userId) {
  try {
    const response = await axios.get(`/api/v1/insights/summary?userId=${userId}&weeks=8`)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Unable to load insights')
  }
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

function formatDate(value) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function sessionsLastSevenDays(workouts) {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 6)
  return workouts.filter((workout) => new Date(`${workout.date}T00:00:00`) >= cutoff).length
}

function getPersonalRecords(workouts) {
  const records = new Map()

  workouts.forEach((workout) => {
    ;(workout.exercises || []).forEach((exercise) => {
      ;(exercise.sets || []).forEach((set) => {
        if (set.isWarmup) {
          return
        }

        const current = {
          name: exercise.name,
          date: workout.date,
          weightKg: Number(set.weightKg) || 0,
          reps: Number(set.reps) || 0,
          estimated1RM: Number(estimatedOneRepMax(Number(set.weightKg) || 0, Number(set.reps) || 0).toFixed(1)),
        }

        const previous = records.get(exercise.name)

        if (!previous || current.estimated1RM > previous.estimated1RM) {
          records.set(exercise.name, current)
        }
      })
    })
  })

  return [...records.values()].sort((left, right) => right.estimated1RM - left.estimated1RM)
}

function getMuscleBalance(workouts) {
  const counts = { push: 0, pull: 0, legs: 0 }

  workouts.forEach((workout) => {
    const muscles = new Set((workout.exercises || []).map((exercise) => (exercise.muscleGroup || '').toLowerCase()))

    if ([...muscles].some((muscle) => ['chest', 'shoulders', 'arms'].includes(muscle))) {
      counts.push += 1
    }

    if ([...muscles].some((muscle) => ['back'].includes(muscle))) {
      counts.pull += 1
    }

    if ([...muscles].some((muscle) => ['legs'].includes(muscle))) {
      counts.legs += 1
    }
  })

  const total = counts.push + counts.pull + counts.legs

  if (!total) {
    return { counts, score: 0 }
  }

  const ideal = total / 3
  const deviation =
    Math.abs(counts.push - ideal) +
    Math.abs(counts.pull - ideal) +
    Math.abs(counts.legs - ideal)

  const score = Math.max(0, Math.round(100 - (deviation / (ideal * 3)) * 100))

  return { counts, score }
}

function weeksWithoutLegs(workouts) {
  const lastLegWorkout = workouts.find((workout) =>
    (workout.exercises || []).some(
      (exercise) => (exercise.muscleGroup || '').toLowerCase() === 'legs',
    ),
  )

  if (!lastLegWorkout) {
    return workouts.length ? Math.max(1, Math.ceil(workouts.length / 2)) : 0
  }

  const today = new Date()
  const lastLegDate = new Date(`${lastLegWorkout.date}T00:00:00`)
  const diffDays = Math.floor((today - lastLegDate) / (1000 * 60 * 60 * 24))
  return Math.max(0, Math.floor(diffDays / 7))
}

function getNoteType(note) {
  if (typeof note === 'object' && note !== null) {
    return note.type || 'suggestion'
  }

  const message = `${note}`.toLowerCase()

  if (message.includes('good consistency') || message.includes('great')) {
    return 'positive'
  }

  if (message.includes('no leg') || message.includes('less than 2 sessions')) {
    return 'warning'
  }

  return 'suggestion'
}

function getNoteMessage(note) {
  if (typeof note === 'object' && note !== null) {
    return note.message || ''
  }

  return `${note}`
}

function getNoteTitle(note) {
  if (typeof note === 'object' && note !== null) {
    return note.title || getNoteType(note)
  }

  return getNoteType(note)
}

function LoadingState() {
  return (
    <div className="stack-lg">
      <div className="stats-grid">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="skeleton skeleton-card" />
        ))}
      </div>
      <div className="skeleton skeleton-chart" />
      <div className="skeleton skeleton-chart" />
    </div>
  )
}

function strengthBarStyle(percent) {
  return { width: `${percent}%` }
}

function ringStyle(percent) {
  return {
    background: `conic-gradient(#34d399 ${percent}%, rgba(255,255,255,0.08) ${percent}% 100%)`,
  }
}

export default function Insights({ user }) {
  const workoutsQuery = useQuery({
    queryKey: ['workouts', user.id],
    queryFn: () => fetchWorkouts(user.id),
  })

  const insightsQuery = useQuery({
    queryKey: ['insights', user.id],
    queryFn: () => fetchInsights(user.id),
  })

  if (workoutsQuery.isLoading || insightsQuery.isLoading) {
    return <LoadingState />
  }

  if (workoutsQuery.error || insightsQuery.error) {
    const message = workoutsQuery.error?.message || insightsQuery.error?.message

    return (
      <div className="status-card status-card--error">
        <div className="empty-emoji">!</div>
        <div className="empty-title">Insights unavailable</div>
        <p className="empty-copy">{message}</p>
      </div>
    )
  }

  const workouts = workoutsQuery.data ?? []
  const insights = insightsQuery.data ?? {}

  if (!workouts.length) {
    return (
      <div className="empty-card">
        <div className="empty-emoji">🧠</div>
        <div className="empty-title">No insights yet</div>
        <p className="empty-copy">Once you log a few workouts, FitTrack will surface coaching notes and balance signals here.</p>
      </div>
    )
  }

  const weeklySessions = sessionsLastSevenDays(workouts)
  const weeklyPercent = Math.min(100, Math.round((weeklySessions / 4) * 100))
  const balance = getMuscleBalance(workouts)
  const oneRepMaxEntries = Object.entries(insights.estimated1RM || {})
    .map(([name, value]) => ({ name, value: Number(value) || 0 }))
    .sort((left, right) => right.value - left.value)
  const maxOneRepMax = oneRepMaxEntries[0]?.value || 1
  const personalRecords = getPersonalRecords(workouts)
  const weeksWithoutLegDays = weeksWithoutLegs(workouts)
  const notes = insights.coachingNotes || []

  return (
    <div className="stack-lg">
      <section className="insight-grid">
        <article className="panel">
          <p className="section-label">Sessions / week goal</p>
          <div className="progress-header">
            <div>
              <h2 className="panel-title">4 sessions target</h2>
              <p className="panel-copy">Based on your last 7 days of training.</p>
            </div>
            <div className="progress-ring" style={ringStyle(weeklyPercent)}>
              <div className="progress-ring__inner">
                <div className="progress-ring__value">{weeklyPercent}%</div>
                <div className="progress-value-copy">{weeklySessions} / 4</div>
              </div>
            </div>
          </div>
        </article>

        <article className="panel">
          <p className="section-label">Muscle balance score</p>
          <h2 className="panel-title">{balance.score}/100</h2>
          <p className="panel-copy">Push, pull, and legs session balance across your current workout history.</p>
          <div className="balance-ratio">
            <div className="balance-ratio__row">
              <span>Push</span>
              <strong>{balance.counts.push}</strong>
            </div>
            <div className="balance-ratio__row">
              <span>Pull</span>
              <strong>{balance.counts.pull}</strong>
            </div>
            <div className="balance-ratio__row">
              <span>Legs</span>
              <strong>{balance.counts.legs}</strong>
            </div>
          </div>
        </article>

        <article className="panel">
          <p className="section-label">Training summary</p>
          <h2 className="panel-title">{insights.totalSessions ?? workouts.length} sessions</h2>
          <p className="panel-copy">
            Averaging {insights.sessionsPerWeek ?? 0} sessions per week over {insights.weeksAnalyzed ?? 8} weeks.
          </p>
          <span className="pill">{user.goal || 'Stay consistent'}</span>
        </article>

        <article className="panel">
          <p className="section-label">Leg focus</p>
          <h2 className="panel-title">
            {weeksWithoutLegDays === 0 ? 'Leg day on track' : `${weeksWithoutLegDays} week${weeksWithoutLegDays === 1 ? '' : 's'} without legs`}
          </h2>
          <p className="panel-copy">
            {weeksWithoutLegDays === 0
              ? 'You have a recent leg session in the log.'
              : 'A lower-body session would help rebalance your week.'}
          </p>
        </article>
      </section>

      <section className="panel">
        <p className="section-label">Estimated 1RM</p>
        <h2 className="panel-title">Relative strength by exercise</h2>
        <p className="panel-copy">Each bar is normalized so your highest current estimated 1RM equals 100%.</p>

        {oneRepMaxEntries.length === 0 ? (
          <div className="empty-card">
            <div className="empty-emoji">🏋️</div>
            <div className="empty-title">No estimated 1RM values yet</div>
            <p className="empty-copy">Log non-warmup sets with weight and reps to unlock these estimates.</p>
          </div>
        ) : (
          <div className="stack-md">
            {oneRepMaxEntries.map((entry) => {
              const percent = Math.max(8, Math.round((entry.value / maxOneRepMax) * 100))

              return (
                <div key={entry.name} className="record-row">
                  <div className="stack-sm">
                    <div className="balance-ratio__row">
                      <span>{entry.name}</span>
                      <strong>{Math.round(entry.value)} kg</strong>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-bar__fill" style={strengthBarStyle(percent)} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <p className="section-label">Personal records</p>
        <h2 className="panel-title">Best set per exercise</h2>

        {personalRecords.length === 0 ? (
          <div className="empty-card">
            <div className="empty-emoji">🏅</div>
            <div className="empty-title">No records available</div>
            <p className="empty-copy">Once you log working sets, your best efforts will appear here.</p>
          </div>
        ) : (
          <div className="stack-md">
            {personalRecords.map((record) => (
              <article key={record.name} className="record-row">
                <div>
                  <strong>{record.name}</strong>
                  <p className="workout-meta">{formatDate(record.date)}</p>
                </div>
                <div>
                  <strong>{record.weightKg} kg</strong>
                  <p className="workout-meta">{record.reps} reps · {record.estimated1RM} kg e1RM</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="stack-md">
        <div>
          <p className="section-label">Coach notes</p>
          <h2 className="panel-title">What stands out right now</h2>
        </div>

        {notes.length === 0 ? (
          <div className="empty-card">
            <div className="empty-emoji">💬</div>
            <div className="empty-title">No coach notes yet</div>
            <p className="empty-copy">Keep logging and FitTrack will start surfacing guidance here.</p>
          </div>
        ) : (
          notes.map((note, index) => {
            const type = getNoteType(note)

            return (
              <article key={`${type}-${index}`} className={`coach-note coach-note--${type}`}>
                <p className="coach-note__type">{type}</p>
                <h3 className="coach-note__title">{getNoteTitle(note)}</h3>
                <p>{getNoteMessage(note)}</p>
              </article>
            )
          })
        )}
      </section>
    </div>
  )
}
