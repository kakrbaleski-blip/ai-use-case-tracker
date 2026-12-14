import { useState } from 'react'
import { STATUSES, reviewUseCase } from '../lib/useCases'

// Status + comment for one entry. Saves through the review_use_case
// database function; the employee's own fields are never sent.
export function ReviewForm({ useCase, onSaved }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const changed =
    status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSaved(false)
    setSaving(true)

    const { data, error } = await reviewUseCase(useCase.id, status, comment)
    setSaving(false)

    if (error) {
      setError(error.message)
      return
    }
    setComment(data.manager_comment ?? '')
    setSaved(true)
    onSaved({
      status: data.status,
      manager_comment: data.manager_comment,
      updated_at: data.updated_at,
    })
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <label>
        Status
        <select value={status} onChange={(e) => { setStatus(e.target.value); setSaved(false) }}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      <label>
        Manager comment
        <textarea rows={3} value={comment} placeholder="Optional"
          onChange={(e) => { setComment(e.target.value); setSaved(false) }} />
      </label>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="button" disabled={saving || !changed}>
          {saving ? 'Saving…' : 'Save review'}
        </button>
        {saved && !changed && <span className="success small" role="status">Review saved.</span>}
      </div>
    </form>
  )
}
