export function Skeleton({ rows = 3 }) {
  return (
    <div className="skeleton-list" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => <div className="skeleton-card" key={index} />)}
    </div>
  )
}

export function ErrorState({ title = 'Could not load data', message, onRetry }) {
  return (
    <div className="state-card error-state" role="alert">
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {onRetry && <button className="secondary-button" type="button" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export function EmptyState({ title, message, action, onAction }) {
  return (
    <div className="state-card">
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {action && <button className="primary-button" type="button" onClick={onAction}>{action}</button>}
    </div>
  )
}
