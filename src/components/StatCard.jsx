// One labelled number on the Dashboard.
export function StatCard({ label, value, hint, featured = false }) {
  return (
    <div className={`card stat-card${featured ? ' featured' : ''}`}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      {hint && <p className="muted small">{hint}</p>}
    </div>
  )
}
