import { Link, useNavigate, useParams } from 'react-router-dom'
import { UseCaseForm } from '../components/UseCaseForm'
import { StatusBadge } from '../components/StatusBadge'
import { useOwnUseCase } from '../hooks/useOwnUseCase'
import { updateUseCase } from '../lib/useCases'

export function EditUseCase() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { loading, useCase, error } = useOwnUseCase(id)

  if (loading) return <p className="muted">Loading…</p>
  if (error) {
    return (
      <section>
        <p className="error" role="alert">{error}</p>
        <Link to="/">Back to my use cases</Link>
      </section>
    )
  }

  async function handleSubmit(values) {
    const result = await updateUseCase(id, values)
    if (!result.error) navigate(`/use-cases/${id}`, { replace: true })
    return result
  }

  return (
    <section>
      <h1>Edit use case</h1>
      <p className="muted">
        Status: <StatusBadge status={useCase.status} /> Editing keeps the current status and manager comment.
      </p>
      <UseCaseForm
        submitLabel="Save changes"
        cancelTo={`/use-cases/${id}`}
        onSubmit={handleSubmit}
        initialValues={{
          title: useCase.title,
          problem: useCase.problem,
          aiTool: useCase.ai_tool,
          departmentId: useCase.department_id,
          hours: String(useCase.hours_saved_per_week),
        }}
      />
    </section>
  )
}
