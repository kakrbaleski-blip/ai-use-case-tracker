import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/auth-context'

export function MyUseCases() {
  const { user, profile } = useAuth()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    // Filter by user_id explicitly: managers can read every entry through
    // RLS, but this page shows only the signed-in user's own entries.
    supabase
      .from('use_cases')
      .select('id, title, ai_tool, hours_saved_per_week, status, manager_comment, departments(name)')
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

  const firstName = profile?.full_name?.split(' ')[0]

  return (
    <section>
      <h1>My use cases</h1>
      <p className="muted">
        {firstName ? `Welcome, ${firstName}. ` : ''}
        Adding and editing entries comes in the next step.
      </p>

      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {!loading && !error && useCases.length === 0 && (
        <div className="card empty">You haven't recorded any AI use cases yet.</div>
      )}

      {useCases.length > 0 && (
        <ul className="use-case-list">
          {useCases.map((uc) => (
            <li key={uc.id} className="card">
              <div className="use-case-head">
                <h2>{uc.title}</h2>
                <span className="badge">{uc.status}</span>
              </div>
              <p className="muted small">
                {uc.ai_tool} · {uc.departments?.name ?? 'No department'} ·{' '}
                {uc.hours_saved_per_week} h/week saved
              </p>
              {uc.manager_comment && (
                <p className="comment">
                  <strong>Manager comment:</strong> {uc.manager_comment}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
