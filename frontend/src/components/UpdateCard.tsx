import { useState } from 'react'
import type { CheckerStatus, UpdateItem } from '../types'
import './UpdateCard.css'

interface Props {
  type: string
  checker: CheckerStatus | null
}

function UpdateRow({ update }: { update: UpdateItem }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <li className={`update-item${expanded ? ' expanded' : ''}`}>
      <button
        type="button"
        className="update-row"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        title={expanded ? undefined : `${update.name}: ${update.current_version} → ${update.new_version}`}
      >
        <span className="update-name">{update.name}</span>
        <span className="update-versions">
          <span className="version version-current">{update.current_version}</span>
          <span className="version-arrow" aria-label="to">→</span>
          <span className="version version-new">{update.new_version}</span>
        </span>
      </button>
    </li>
  )
}

export function UpdateCard({ type, checker }: Props) {
  if (!checker) {
    return (
      <section className="update-card card-loading" aria-busy="true">
        <header className="card-header">
          <h2 className="card-title">{type}</h2>
          <span className="skeleton skeleton-badge" />
        </header>
        <div className="card-body">
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line skeleton-line-short" />
        </div>
      </section>
    )
  }

  const state = checker.error ? 'error' : checker.update_available ? 'updates' : 'ok'
  const count = checker.updates.length
  const badgeText =
    state === 'error' ? 'Error' : state === 'updates' ? `${count} update${count !== 1 ? 's' : ''}` : 'Up to date'

  return (
    <section className={`update-card card-${state}`}>
      <header className="card-header">
        <h2 className="card-title">{type}</h2>
        <span className={`badge badge-${state}`}>{badgeText}</span>
      </header>

      {checker.error && (
        <div className="card-body">
          <p className="card-error-message">{checker.error}</p>
        </div>
      )}

      {count > 0 && (
        <ul className="update-list">
          {checker.updates.map((u) => (
            <UpdateRow key={u.name} update={u} />
          ))}
        </ul>
      )}
    </section>
  )
}
