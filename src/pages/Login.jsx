import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { DemoManagerAccess } from '../components/DemoManagerAccess'
import { RepoFooter } from '../components/RepoFooter'

const LOGIN_PHOTO_URL =
  'https://cdn.21st.dev/assets/mirror/77/77284ad97d21e0dee793a11589164ab18f735a615b2cb38498848185ff58da92.jpg'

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
    <div className="login-page">
      <main className="login-main">
        <div className="login-inner">
          <p className="login-wordmark">
            <span className="login-wordmark-mark" aria-hidden="true" />
            AI Use Case Tracker
          </p>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-heading">
              <h1>Welcome</h1>
              <p>Log in to record and review how your team uses AI.</p>
            </div>

            <label className="login-field">
              <span>Email</span>
              <input type="email" autoComplete="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} />
            </label>

            <label className="login-field">
              <span>Password</span>
              <input type="password" autoComplete="current-password" required value={password}
                onChange={(e) => setPassword(e.target.value)} />
            </label>

            {error && <p className="error" role="alert">{error}</p>}

            <button type="submit" className="button login-submit" disabled={submitting}>
              {submitting ? 'Logging in…' : 'Log in'}
            </button>

            <p className="login-signup">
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
      </main>

      <div className="login-photo" aria-hidden="true">
        <img src={LOGIN_PHOTO_URL} alt="" decoding="async" />
      </div>
    </div>
  )
}
