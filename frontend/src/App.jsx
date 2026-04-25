import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import WorkoutLogger from './components/WorkoutLogger'

const ProgressCharts = lazy(() => import('./components/ProgressCharts'))
const Insights = lazy(() => import('./components/Insights'))

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂', shortcut: 'D' },
  { id: 'log', label: 'Workouts', icon: '◱', shortcut: 'W' },
  { id: 'exercises', label: 'Exercises', icon: '↯', shortcut: 'E' },
  { id: 'progress', label: 'Progress', icon: '⌁', shortcut: 'P' },
  { id: 'insights', label: 'Nutrition', icon: '◌', shortcut: 'N' },
  { id: 'calendar', label: 'Calendar', icon: '□', shortcut: 'C' },
]

const SIDE_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: '⌂' },
  { id: 'progress', label: 'Analytics', icon: '⌁' },
  { id: 'insights', label: 'Personal Bests', icon: '♢' },
  { id: 'log', label: 'Goals', icon: '◎' },
  { id: 'exercises', label: 'Programs', icon: '▤' },
  { id: 'calendar', label: 'Measurements', icon: '▥' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
]

function normalizeAuthUser(payload) {
  return {
    id: payload?.id ?? null,
    email: payload?.email ?? '',
    displayName: payload?.displayName ?? '',
    goal: payload?.goal ?? '',
  }
}

function loadStoredUser() {
  try {
    const stored = window.localStorage.getItem('fittrack.user')
    return stored ? normalizeAuthUser(JSON.parse(stored)) : null
  } catch {
    window.localStorage.removeItem('fittrack.user')
    return null
  }
}

function PageFallback() {
  return (
    <div className="stack-lg">
      <div className="skeleton skeleton-card" />
      <div className="skeleton skeleton-chart" />
    </div>
  )
}

function renderPage(page, user, setPage) {
  if (page === 'dashboard') {
    return <Dashboard user={user} onNavigate={setPage} />
  }

  if (page === 'log' || page === 'exercises') {
    return <WorkoutLogger user={user} />
  }

  if (page === 'progress') {
    return <ProgressCharts user={user} />
  }

  if (page === 'calendar' || page === 'settings') {
    return <Dashboard user={user} onNavigate={setPage} />
  }

  return <Insights user={user} />
}

function getFirstName(user) {
  const source = user.displayName || user.email || 'Athlete'
  return source.split(' ')[0].split('@')[0]
}

export default function App() {
  const queryClient = useQueryClient()
  const [user, setUser] = useState(loadStoredUser)
  const [page, setPage] = useState('dashboard')
  const [renderedPage, setRenderedPage] = useState('dashboard')
  const [isPageVisible, setIsPageVisible] = useState(true)

  const changePage = useCallback((nextPage) => {
    if (nextPage === page) {
      return
    }

    setPage(nextPage)
    setIsPageVisible(false)
  }, [page])

  useEffect(() => {
    if (!user) {
      return undefined
    }

    const handleKeyDown = (event) => {
      const targetTag = event.target?.tagName
      const isTypingTarget = ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag)

      if (isTypingTarget || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      const shortcutMap = {
        d: 'dashboard',
        w: 'log',
        e: 'exercises',
        p: 'progress',
        n: 'insights',
        c: 'calendar',
      }

      const nextPage = shortcutMap[event.key?.toLowerCase()]

      if (nextPage) {
        event.preventDefault()
        changePage(nextPage)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [changePage, user])

  useEffect(() => {
    if (page === renderedPage) {
      return undefined
    }

    const timer = window.setTimeout(() => {
      setRenderedPage(page)
      window.requestAnimationFrame(() => setIsPageVisible(true))
    }, 140)

    return () => window.clearTimeout(timer)
  }, [page, renderedPage])

  const handleLogin = async (apiUser) => {
    await queryClient.cancelQueries()
    queryClient.clear()
    const normalizedUser = normalizeAuthUser(apiUser)
    window.localStorage.setItem('fittrack.user', JSON.stringify(normalizedUser))
    setUser(normalizedUser)
    setPage('dashboard')
    setRenderedPage('dashboard')
    setIsPageVisible(true)
  }

  const handleLogout = async () => {
    await queryClient.cancelQueries()
    queryClient.clear()
    window.localStorage.removeItem('fittrack.user')
    setUser(null)
    setPage('dashboard')
    setRenderedPage('dashboard')
    setIsPageVisible(true)
  }

  if (!user) {
    return (
      <div className="app-shell app-shell--auth">
        <Login onLogin={handleLogin} />
      </div>
    )
  }

  const firstName = getFirstName(user)

  return (
    <div className="app-shell dashboard-shell">
      <aside className="sidebar" aria-label="Workspace navigation">
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            ▰
          </div>
          <div className="brand-title">FitTrack</div>
        </div>

        <nav className="side-nav">
          {SIDE_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`side-nav-button ${page === item.id ? 'is-active' : ''}`}
              onClick={() => changePage(item.id)}
            >
              <span className="nav-glyph" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-card">
          <div className="sidebar-score">
            <strong>12</strong>
            <span>day streak</span>
          </div>
          <div className="mini-week" aria-hidden="true">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
              <span key={`${day}-${index}`} className={index < 5 ? 'is-done' : ''}>{day}</span>
            ))}
          </div>
        </div>
      </aside>

      <div className="app-frame dashboard-frame">
        <header className="app-header">
          <nav className="top-nav" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-button ${page === item.id ? 'is-active' : ''}`}
                onClick={() => changePage(item.id)}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="header-actions">
            <button type="button" className="icon-button" aria-label="Search">
              ⌕
            </button>
            <button type="button" className="icon-button has-dot" aria-label="Notifications">
              ♢
            </button>
            <button
              type="button"
              className="profile-button"
              onClick={handleLogout}
              title="Logout"
            >
              <span className="avatar" aria-hidden="true">{firstName.slice(0, 1).toUpperCase()}</span>
              <span>{user.displayName || user.email}</span>
              <span aria-hidden="true">⌄</span>
            </button>
          </div>
        </header>

        <Suspense fallback={<PageFallback />}>
          <main className={`page-transition ${isPageVisible ? 'is-visible' : ''}`}>
            {renderPage(renderedPage, user, changePage)}
          </main>
        </Suspense>
      </div>

      <nav className="mobile-tabbar" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`tabbar-button ${page === item.id ? 'is-active' : ''}`}
            onClick={() => changePage(item.id)}
          >
            <span className="tabbar-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        ))}

        <button
          type="button"
          className="tabbar-button"
          onClick={handleLogout}
        >
          <span className="tabbar-icon" aria-hidden="true">
            ↩
          </span>
          <span>Logout</span>
        </button>
      </nav>
    </div>
  )
}
