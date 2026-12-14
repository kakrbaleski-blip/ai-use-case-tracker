import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useDepartments } from '../hooks/useDepartments'
import { StatCard } from '../components/StatCard'
import { StatusBadge } from '../components/StatusBadge'
import {
  countByStatus,
  formatDecimalHours,
  hoursByDepartmentInUse,
  rankAiTools,
  totalHoursInUse,
} from '../lib/dashboardMetrics'

// hours is loaded as text so decimals are summed exactly (see dashboardMetrics.js).
const DASHBOARD_COLUMNS = 'id, status, ai_tool, department_id, hours:hours_saved_per_week::text'

function pluralEntries(count) {
  return `${count} ${count === 1 ? 'entry' : 'entries'}`
}

// Manager-only (RequireManager in App.jsx). RLS lets managers read every entry.
export function Dashboard() {
  const { departments, loading: departmentsLoading, error: departmentsError } = useDepartments()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    supabase
      .from('use_cases')
      .select(DASHBOARD_COLUMNS)
      .then(({ data, error }) => {
        if (!active) return
        if (error) setError(error.message)
        else setRows(data)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const metrics = useMemo(
    () => ({
      totalHours: totalHoursInUse(rows),
      byDepartment: hoursByDepartmentInUse(rows, departments),
      byStatus: countByStatus(rows),
      tools: rankAiTools(rows),
    }),
    [rows, departments],
  )

  const loadError = error || departmentsError

  return (
    <section>
      <h1>Dashboard</h1>
      <p className="muted">
        {loading
          ? 'Live from all use case entries.'
          : rows.length === 1
            ? 'Live from 1 use case entry.'
            : `Live from all ${rows.length} use case entries.`}{' '}
        Hours count only entries marked In use.
      </p>

      {(loading || departmentsLoading) && <p className="muted">Loading…</p>}
      {loadError && <p className="error" role="alert">{loadError}</p>}

      {!loading && !departmentsLoading && !loadError && (
        <>
          <div className="stat-grid">
            <StatCard
              featured
              label="Hours saved per week (In use only)"
              value={formatDecimalHours(metrics.totalHours)}
              hint={`From ${pluralEntries(metrics.byDepartment.reduce((n, d) => n + d.entries, 0))} in use`}
            />
          </div>

          <h2 className="section-title">Use cases by status</h2>
          <p className="muted small">All entries.</p>
          <div className="stat-grid status-grid">
            {metrics.byStatus.map(({ status, count }) => (
              <StatCard key={status} label={<StatusBadge status={status} />} value={count} />
            ))}
          </div>

          <div className="dashboard-tables">
            <div className="card">
              <h2>Weekly hours by department</h2>
              <p className="muted small">In use entries only.</p>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Department</th>
                    <th scope="col" className="num">In use entries</th>
                    <th scope="col" className="num">Hours / week</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.byDepartment.map((d) => (
                    <tr key={d.id}>
                      <td>{d.name}</td>
                      <td className="num">{d.entries}</td>
                      <td className="num">{d.hours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h2>Most-used AI tools</h2>
              <p className="muted small">All entries, ranked by number of entries.</p>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col" className="num">#</th>
                    <th scope="col">AI tool</th>
                    <th scope="col" className="num">Entries</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.tools.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="muted">No entries yet.</td>
                    </tr>
                  ) : (
                    metrics.tools.map((t, i) => (
                      <tr key={t.tool}>
                        <td className="num">{i + 1}</td>
                        <td>{t.tool}</td>
                        <td className="num">{t.count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
