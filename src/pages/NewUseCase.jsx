import { useNavigate } from 'react-router-dom'
import { UseCaseForm } from '../components/UseCaseForm'
import { createUseCase } from '../lib/useCases'

export function NewUseCase() {
  const navigate = useNavigate()

  async function handleSubmit(values) {
    const { error } = await createUseCase(values)
    if (!error) navigate('/', { replace: true })
    return { error }
  }

  return (
    <section>
      <h1>Add use case</h1>
      <p className="muted">New entries start with the status Idea until a manager reviews them.</p>
      <UseCaseForm submitLabel="Save use case" cancelTo="/" onSubmit={handleSubmit} />
    </section>
  )
}
