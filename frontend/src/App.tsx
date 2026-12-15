import { useEffect, useState } from 'react'
import type { CheckerStatus } from './types'
import { UpdateCard } from './components/UpdateCard'
import './App.css'

const EXAMPLE_CHECKERS: CheckerStatus[] = [
  {
    type: 'Docker',
    update_available: true,
    updates: [
      { name: 'nginx', current_version: '1.25.3', new_version: '1.27.0' },
      { name: 'postgres', current_version: 'sha256:83f2ad12681a', new_version: 'sha256:8cb20d16e01a' },
    ],
    error: null,
  },
  {
    type: 'TrueNAS Apps',
    update_available: true,
    updates: [
      { name: 'immich', current_version: '1.2.15 (v1.119.1)', new_version: '1.3.2 (v1.121.0)' },
      { name: 'nextcloud', current_version: '1.4.8 (30.0.2)', new_version: '1.5.0 (30.0.4)' },
      { name: 'ghcr.io/home-assistant/home-assistant', current_version: '2024.11.3', new_version: '2024.12.1' },
    ],
    error: null,
  },
  {
    type: 'Home Assistant',
    update_available: false,
    updates: [],
    error: null,
  },
]

type CheckerItem = {
  type: string
  status: CheckerStatus | null
}

async function fetchCheckerTypes(): Promise<string[]> {
  const res = await fetch('/checkers')
  if (!res.ok) throw new Error(`Server returned ${res.status}`)
  return await res.json() as string[]
}

async function fetchChecker(type: string): Promise<CheckerStatus> {
  try {
    const res = await fetch(`/checkers/${encodeURIComponent(type)}`)
    if (res.ok) return await res.json() as CheckerStatus
    let detail = `HTTP ${res.status}`
    try {
      const body = await res.json()
      if (typeof body?.detail === 'string') detail = body.detail
    } catch { /* ignore */ }
    return { type, update_available: false, updates: [], error: detail }
  } catch (e) {
    return {
      type,
      update_available: false,
      updates: [],
      error: e instanceof Error ? e.message : 'Failed to fetch',
    }
  }
}

export default function App() {
  const [checkers, setCheckers] = useState<CheckerItem[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [refreshing, setRefreshing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)

  async function loadCheckers() {
    setLoadingList(true)
    setRefreshing(true)
    setError(null)
    setCheckers([])

    let types: string[]
    try {
      types = await fetchCheckerTypes()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch checker list')
      setLoadingList(false)
      setRefreshing(false)
      return
    }

    setCheckers(types.map((type) => ({ type, status: null })))
    setLoadingList(false)

    const fetches = types.map((type) =>
      fetchChecker(type).then((status) => {
        setCheckers((prev) =>
          prev.map((c) => (c.type === type ? { ...c, status } : c))
        )
      })
    )
    Promise.all(fetches).then(() => {
      setLastRefresh(new Date())
      setRefreshing(false)
    })
  }

  useEffect(() => {
    (async () => {
      await loadCheckers()
    })()
  }, [])

  const statuses = checkers.map((c) => c.status)
  const summary = {
    updates: statuses.reduce((n, s) => n + (s && !s.error ? s.updates.length : 0), 0),
    errors: statuses.filter((s) => s?.error).length,
    ok: statuses.filter((s) => s && !s.error && !s.update_available).length,
  }
  const showSummary = !error && checkers.length > 0

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="header-title">
            <img src="/favicon.svg" alt="" className="header-logo" />
            <h1>Upstate</h1>
          </div>
          <div className="header-right">
            {lastRefresh && (
              <span className="last-refresh" title={lastRefresh.toLocaleString()}>
                <span className="last-refresh-label">Updated </span>
                {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              className="refresh-btn"
              onClick={loadCheckers}
              disabled={refreshing}
              aria-label="Refresh"
            >
              <svg
                className={`refresh-icon${refreshing ? ' spinning' : ''}`}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
              </svg>
              <span className="refresh-label">{refreshing ? 'Refreshing' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        {showSummary && (
          <div className="summary" aria-live="polite">
            <div className="summary-item summary-updates">
              <span className="summary-value">{summary.updates}</span>
              <span className="summary-label">update{summary.updates !== 1 ? 's' : ''} available</span>
            </div>
            <div className="summary-item summary-ok">
              <span className="summary-value">{summary.ok}</span>
              <span className="summary-label">up to date</span>
            </div>
            <div className="summary-item summary-errors">
              <span className="summary-value">{summary.errors}</span>
              <span className="summary-label">error{summary.errors !== 1 ? 's' : ''}</span>
            </div>
          </div>
        )}

        {loadingList && checkers.length === 0 && !error && (
          <div className="status-message">Loading…</div>
        )}

        {error && (
          <>
            <div className="notice notice-error">
              <strong>Could not reach the API:</strong> {error}
              <span className="notice-sub">Showing example data.</span>
            </div>
            <div className="card-grid">
              {EXAMPLE_CHECKERS.map((c) => (
                <UpdateCard key={c.type} type={c.type} checker={c} />
              ))}
            </div>
          </>
        )}

        {!error && checkers.length > 0 && (
          <div className="card-grid">
            {checkers.map((c) => (
              <UpdateCard key={c.type} type={c.type} checker={c.status} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
