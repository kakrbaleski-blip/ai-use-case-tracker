import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { STATUSES, formatHours } from '../lib/useCases'
import { useDepartments } from '../hooks/useDepartments'
import { StatusBadge } from '../components/StatusBadge'
import { ReviewForm } from '../components/ReviewForm'

const REVIEW_COLUMNS =
  'id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, created_at, updated_at, department_id, departments(name), profiles(full_name)'

// Manager-only page. RLS lets managers read every entry and every author's
// profile; changes go only through review_use_case().
export function ReviewUseCases() {
  const { departments } = useDepartments()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)

  // Filters live in the URL (?status=…&department=…) so they survive a reload.
  const [searchParams, setSearchParams] = useSearchParams()
  const statusFilter = searchParams.get('status') ?? ''
  const departmentFilter = searchParams.get('department') ?? ''

  useEffect(() => {
    let active = true
    supabase
      .from('use_cases')
      .select(REVIEW_COLUMNS)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return
        if (error) setError(error.message)
        else setUseCases(data)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  // Both filters apply together.
  const visible = useMemo(
    () =>
      useCases.filter(
        (uc) =>
          (!statusFilter || uc.status === statusFilter) &&
          (!departmentFilter || uc.department_id === departmentFilter),
      ),
    [useCases, statusFilter, departmentFilter],
  )

  function setFilter(name, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(name, value)
    else next.delete(name)
    setSearchParams(next, { replace: true })
  }

  function handleSaved(id, changes) {
    setUseCases((list) => list.map((uc) => (uc.id === id ? { ...uc, ...changes } : uc)))
  }

  return (
    <section>
      <h1>Review use cases</h1>
      <p className="muted">All entries, newest first. Set the status and leave a comment for the author.</p>

      <div className="filters card">
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Department
          <select value={departmentFilter} onChange={(e) => setFilter('department', e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        {(statusFilter || departmentFilter) && (
          <button type="button" className="link-button" onClick={() => setSearchParams({}, { replace: true })}>
            Clear filters
          </button>
        )}
      </div>

      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && (
        <p className="muted small">
          Showing {visible.length} of {useCases.length} {useCases.length === 1 ? 'entry' : 'entries'}
        </p>
      )}

      {!loading && !error && visible.length === 0 && (
        <div className="card empty">
          {useCases.length === 0 ? 'No use cases have been submitted yet.' : 'No entries match these filters.'}
        </div>
      )}

      <ul className="use-case-list">
        {visible.map((uc) => {
          const open = openId === uc.id
          return (
            <li key={uc.id} className="card">
              <p className="muted small author">
                {uc.profiles?.full_name || 'Unknown author'} · {new Date(uc.created_at).toLocaleDateString()}
              </p>
              <div className="use-case-head">
                <h2>{uc.title}</h2>
                <StatusBadge status={uc.status} />
              </div>
              <p className="muted small">
                {uc.departments?.name ?? 'No department'} · {uc.ai_tool} · {formatHours(uc.hours_saved_per_week)}
              </p>
              {uc.manager_comment && !open && (
                <p className="comment pre-wrap">
                  <strong>Comment:</strong> {uc.manager_comment}
                </p>
              )}

              <div className="row-actions">
                <button type="button" className="link-button" aria-expanded={open}
                  onClick={() => setOpenId(open ? null : uc.id)}>
                  {open ? 'Close' : 'Review'}
                </button>
              </div>

              {open && (
                <div className="review-panel">
                  <h3>Problem it solves</h3>
                  <p className="pre-wrap">{uc.problem}</p>
                  <ReviewForm useCase={uc} onSaved={(changes) => handleSaved(uc.id, changes)} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
