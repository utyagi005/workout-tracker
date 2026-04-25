import { useState } from 'react'
import axios from 'axios'

const INITIAL_FORM = {
  email: '',
  password: '',
  displayName: '',
  goal: '',
}

async function submitAuth(mode, form) {
  try {
    const url = mode === 'login' ? '/api/v1/auth/login' : '/api/v1/auth/register'
    const response = await axios.post(url, form)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Something went wrong')
  }
}

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(INITIAL_FORM)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const handleSubmit = async (event) => {
    event?.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = await submitAuth(mode, form)
      await onLogin(data)
      setForm(INITIAL_FORM)
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-layout">
      <section className="panel">
        <p className="section-label">Welcome back</p>
        <h1 className="page-title">Train with a cleaner rhythm.</h1>
        <p className="page-description">
          FitTrack keeps your sessions, charts, and coaching notes in one focused workspace.
        </p>

        <div className="stack-md">
          <div className="auth-feature">
            <strong>Faster logging</strong>
            Save a session, preload templates, and copy your latest routine without digging.
          </div>
          <div className="auth-feature">
            <strong>Useful feedback</strong>
            Review streaks, strength trends, and muscle balance with clear summaries.
          </div>
          <div className="auth-feature">
            <strong>Built for consistency</strong>
            Keep your recent workouts, goals, and personal records easy to revisit.
          </div>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            className={`auth-tab ${mode === 'login' ? 'is-active' : ''}`}
            onClick={() => setMode('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === 'register' ? 'is-active' : ''}`}
            onClick={() => setMode('register')}
          >
            Register
          </button>
        </div>

        <p className="section-label">{mode === 'login' ? 'Login' : 'Create account'}</p>
        <h2 className="auth-title">FitTrack</h2>
        <p className="auth-copy">
          {mode === 'login'
            ? 'Use the email and password from your latest registration.'
            : 'Create your account and we will use your display name in the header immediately after sign-in.'}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field-stack">
            {mode === 'register' && (
              <>
                <label>
                  <div className="field-label">Display name</div>
                  <input
                    className="input"
                    placeholder="Alex Carter"
                    value={form.displayName}
                    onChange={(event) => updateField('displayName', event.target.value)}
                    autoComplete="name"
                    required
                  />
                </label>

                <label>
                  <div className="field-label">Goal</div>
                  <input
                    className="input"
                    placeholder="Build strength and stay consistent"
                    value={form.goal}
                    onChange={(event) => updateField('goal', event.target.value)}
                  />
                </label>
              </>
            )}

            <label>
              <div className="field-label">Email</div>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label>
              <div className="field-label">Password</div>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(event) => updateField('password', event.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={8}
                required
              />
            </label>
          </div>

          <div className="auth-actions">
            {error && (
              <div className="status-card status-card--error">
                <div className="empty-emoji">!</div>
                <div className="empty-title">Authentication failed</div>
                <p className="empty-copy">{error}</p>
              </div>
            )}

            <button
              type="submit"
              className="button button--primary"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>

            <button
              type="button"
              className="button button--secondary"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Need an account?' : 'Already have an account?'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
