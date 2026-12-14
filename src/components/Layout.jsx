import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../context/auth-context'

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
        <span className="brand">AI Use Case Tracker</span>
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
    </div>
  )
}
