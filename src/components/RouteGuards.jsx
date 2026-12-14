import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context'

function Loading() {
  return <p className="centered muted">Loading…</p>
}

// Signed-out visitors are sent to /login; they return here after signing in.
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

// Signed-in users don't need the login or sign-up pages.
export function RedirectIfSignedIn() {
  const { user, loading } = useAuth()

  if (loading) return <Loading />
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}
