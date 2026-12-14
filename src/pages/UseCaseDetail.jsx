import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { StatusBadge } from '../components/StatusBadge'
import { useOwnUseCase } from '../hooks/useOwnUseCase'
import { confirmDelete, deleteUseCase, formatHours } from '../lib/useCases'

export function UseCaseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { loading, useCase, error } = useOwnUseCase(id)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  if (loading) return <p className="muted">Loading…</p>
  if (error) {
    return (
      <section>
        <p className="error" role="alert">{error}</p>
        <Link to="/">Back to my use cases</Link>
      </section>
    )
  }

  async function handleDelete() {
    if (!confirmDelete(useCase.title)) return
    setDeleting(true)
    const { error } = await deleteUseCase(id)
    if (error) {
      setDeleteError(error.message)
      setDeleting(false)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <section>
      <p><Link to="/">← My use cases</Link></p>

      <article className="card detail">
        <div className="use-case-head">
          <h1>{useCase.title}</h1>
          <StatusBadge status={useCase.status} />
        </div>

        <dl>
          <dt>Problem it solves</dt>
          <dd className="pre-wrap">{useCase.problem}</dd>
          <dt>AI tool</dt>
          <dd>{useCase.ai_tool}</dd>
          <dt>Department</dt>
          <dd>{useCase.departments?.name ?? '—'}</dd>
          <dt>Hours saved per week</dt>
          <dd>{formatHours(useCase.hours_saved_per_week)}</dd>
          <dt>Manager comment</dt>
          <dd className="pre-wrap">{useCase.manager_comment || <span className="muted">No comment yet.</span>}</dd>
        </dl>

        <p className="muted small">
          Added {new Date(useCase.created_at).toLocaleDateString()} · Last updated{' '}
          {new Date(useCase.updated_at).toLocaleDateString()}
        </p>

        {deleteError && <p className="error" role="alert">{deleteError}</p>}

        <div className="form-actions">
          <Link to={`/use-cases/${id}/edit`} className="button">Edit</Link>
          <button type="button" className="button danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </article>
    </section>
  )
}
