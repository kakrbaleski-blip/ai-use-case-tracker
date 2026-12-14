import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDepartments } from '../hooks/useDepartments'
import { AI_TOOLS } from '../lib/useCases'

const EMPTY = { title: '', problem: '', aiTool: '', departmentId: '', hours: '' }

function validate(values) {
  const errors = {}
  if (!values.title.trim()) errors.title = 'Title is required.'
  if (!values.problem.trim()) errors.problem = 'Describe the problem it solves.'
  if (!values.aiTool) errors.aiTool = 'Choose an AI tool.'
  if (!values.departmentId) errors.departmentId = 'Choose a department.'

  const raw = String(values.hours).trim()
  const hours = Number(raw)
  if (raw === '') errors.hours = 'Enter hours saved per week (0 or more).'
  else if (!Number.isFinite(hours)) errors.hours = 'Enter a valid number, for example 2.25.'
  else if (hours < 0) errors.hours = 'Hours must be 0 or more.'
  return errors
}

// Shared by "Add use case" and "Edit use case". Status and manager comment
// are deliberately not part of this form: only managers can change them.
export function UseCaseForm({ initialValues = EMPTY, submitLabel, cancelTo, onSubmit }) {
  const { departments, loading: departmentsLoading, error: departmentsError } = useDepartments()
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Keep an older, non-standard tool value selectable when editing.
  const toolOptions =
    initialValues.aiTool && !AI_TOOLS.includes(initialValues.aiTool)
      ? [...AI_TOOLS, initialValues.aiTool]
      : AI_TOOLS

  function setField(field) {
    return (event) => {
      setValues((v) => ({ ...v, [field]: event.target.value }))
      setErrors((e) => ({ ...e, [field]: undefined }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    const { error } = await onSubmit(values)
    setSubmitting(false)
    if (error) setSubmitError(error.message)
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <label>
        Title
        <input type="text" value={values.title} onChange={setField('title')}
          maxLength={200} aria-invalid={Boolean(errors.title)} required />
        {errors.title && <span className="error small">{errors.title}</span>}
      </label>

      <label>
        Problem it solves
        <textarea rows={5} value={values.problem} onChange={setField('problem')}
          aria-invalid={Boolean(errors.problem)} required />
        {errors.problem && <span className="error small">{errors.problem}</span>}
      </label>

      <div className="form-row">
        <label>
          AI tool
          <select value={values.aiTool} onChange={setField('aiTool')}
            aria-invalid={Boolean(errors.aiTool)} required>
            <option value="">Choose a tool…</option>
            {toolOptions.map((tool) => (
              <option key={tool} value={tool}>{tool}</option>
            ))}
          </select>
          {errors.aiTool && <span className="error small">{errors.aiTool}</span>}
        </label>

        <label>
          Department
          <select value={values.departmentId} onChange={setField('departmentId')}
            disabled={departmentsLoading} aria-invalid={Boolean(errors.departmentId)} required>
            <option value="">{departmentsLoading ? 'Loading…' : 'Choose a department…'}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          {errors.departmentId && <span className="error small">{errors.departmentId}</span>}
          {departmentsError && <span className="error small">Could not load departments: {departmentsError}</span>}
        </label>

        <label>
          Hours saved per week
          <input type="number" inputMode="decimal" min="0" step="any"
            value={values.hours} onChange={setField('hours')}
            aria-invalid={Boolean(errors.hours)} required />
          {errors.hours && <span className="error small">{errors.hours}</span>}
        </label>
      </div>

      {submitError && <p className="error" role="alert">{submitError}</p>}

      <div className="form-actions">
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <Link to={cancelTo} className="button secondary">Cancel</Link>
      </div>
    </form>
  )
}
