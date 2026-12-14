import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { RepoFooter } from './RepoFooter'

export function Layout() {
  const { user, profile, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    const { error } = await signOut()
    if (error) {
      console.error('Sign out failed:', error.message)
      setSigningOut(false)
    }
    // On success the auth listener clears the session and RequireAuth
    // redirects to /login.
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-nav">
          <span className="brand">AI Use Case Tracker</span>
          <nav>
            <NavLink to="/" end>My use cases</NavLink>
            {profile?.role === 'manager' && (
              <>
                <NavLink to="/review">Review</NavLink>
                <NavLink to="/dashboard">Dashboard</NavLink>
              </>
            )}
          </nav>
        </div>
        <div className="topbar-user">
          <span>{profile?.full_name || user?.email}</span>
          {profile?.role && <span className="badge">{profile.role}</span>}
          <button type="button" className="button secondary" onClick={handleSignOut} disabled={signingOut}>
            {signingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
      <RepoFooter />
    </div>
  )
}
