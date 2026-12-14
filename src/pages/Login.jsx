import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { DemoManagerAccess } from '../components/DemoManagerAccess'
import { RepoFooter } from '../components/RepoFooter'

export function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await signIn({ email: email.trim(), password })
    setSubmitting(false)

    if (error) {
      setError(error.message)
      return
    }
    navigate(location.state?.from?.pathname ?? '/', { replace: true })
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={handleSubmit}>
        <h1>Log in</h1>
        <p className="muted">AI Use Case Tracker</p>

        <label>
          Email
          <input type="email" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </label>

        <label>
          Password
          <input type="password" autoComplete="current-password" required value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>

        <p className="muted small">
          No account yet? <Link to="/signup">Sign up</Link>
        </p>
      </form>

      <DemoManagerAccess
        onUse={(demo) => {
          setEmail(demo.email)
          setPassword(demo.password)
          setError('')
        }}
      />

      <RepoFooter />
    </div>
  )
}
