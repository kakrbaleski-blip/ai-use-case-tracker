import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/auth-context'
import { StatusBadge } from '../components/StatusBadge'
import { USE_CASE_COLUMNS, confirmDelete, deleteUseCase, formatHours } from '../lib/useCases'

export function MyUseCases() {
  const { user, profile } = useAuth()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let active = true

    // Filter by user_id explicitly: managers can read every entry through
    // RLS, but this page shows only the signed-in user's own entries.
    supabase
      .from('use_cases')
      .select(USE_CASE_COLUMNS)
      .eq('user_id', user.id)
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
  }, [user.id])

  async function handleDelete(useCase) {
    if (!confirmDelete(useCase.title)) return
    setError('')
    setDeletingId(useCase.id)
    const { error } = await deleteUseCase(useCase.id)
    setDeletingId(null)
    if (error) setError(error.message)
    else setUseCases((list) => list.filter((uc) => uc.id !== useCase.id))
  }

  const firstName = profile?.full_name?.split(' ')[0]

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>My use cases</h1>
          {firstName && <p className="muted">Welcome, {firstName}.</p>}
        </div>
        <Link to="/use-cases/new" className="button">Add use case</Link>
      </div>

      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && useCases.length === 0 && (
        <div className="card empty">
          You haven't recorded any AI use cases yet. Use <strong>Add use case</strong> to add your first.
        </div>
      )}

      {useCases.length > 0 && (
        <ul className="use-case-list">
          {useCases.map((uc) => (
            <li key={uc.id} className="card">
              <div className="use-case-head">
                <h2><Link to={`/use-cases/${uc.id}`}>{uc.title}</Link></h2>
                <StatusBadge status={uc.status} />
              </div>
              <p className="muted small">
                {uc.ai_tool} · {formatHours(uc.hours_saved_per_week)} · {uc.departments?.name ?? 'No department'}
              </p>
              {uc.manager_comment && (
                <p className="comment pre-wrap">
                  <strong>Manager comment:</strong> {uc.manager_comment}
                </p>
              )}
              <div className="row-actions">
                <Link to={`/use-cases/${uc.id}`}>View</Link>
                <Link to={`/use-cases/${uc.id}/edit`}>Edit</Link>
                <button type="button" className="link-button danger-text"
                  onClick={() => handleDelete(uc)} disabled={deletingId === uc.id}>
                  {deletingId === uc.id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
