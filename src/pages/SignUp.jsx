import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { RepoFooter } from '../components/RepoFooter'

const MIN_PASSWORD_LENGTH = 6 // Supabase's default minimum

export function SignUp() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [checkEmail, setCheckEmail] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!fullName.trim()) {
      setError('Please enter your full name.')
      return
    }

    setSubmitting(true)
    const { data, error } = await signUp({
      fullName: fullName.trim(),
      email: email.trim(),
      password,
    })
    setSubmitting(false)

    if (error) {
      setError(error.message)
      return
    }

    // If email confirmation is on in Supabase, there is no session yet.
    if (data.session) navigate('/', { replace: true })
    else setCheckEmail(true)
  }

  if (checkEmail) {
    return (
      <div className="auth-page">
        <div className="card auth-card">
          <h1>Check your email</h1>
          <p>
            We sent a confirmation link to <strong>{email.trim()}</strong>. Open it,
            then log in.
          </p>
          <Link className="button" to="/login">Go to login</Link>
        </div>
        <RepoFooter />
      </div>
    )
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={handleSubmit}>
        <h1>Sign up</h1>
        <p className="muted">New accounts start as employees.</p>

        <label>
          Full name
          <input type="text" autoComplete="name" required value={fullName}
            onChange={(e) => setFullName(e.target.value)} />
        </label>

        <label>
          Email
          <input type="email" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </label>

        <label>
          Password
          <input type="password" autoComplete="new-password" required
            minLength={MIN_PASSWORD_LENGTH} value={password}
            onChange={(e) => setPassword(e.target.value)} />
          <span className="muted small">At least {MIN_PASSWORD_LENGTH} characters.</span>
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="muted small">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
      <RepoFooter />
    </div>
  )
}
