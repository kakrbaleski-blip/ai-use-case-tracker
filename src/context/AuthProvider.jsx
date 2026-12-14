import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  // The loaded profile, tagged with the user it belongs to, so a stale
  // profile is never shown after switching users.
  const [loadedProfile, setLoadedProfile] = useState({ userId: null, data: null })

  const userId = session?.user?.id ?? null
  const profileLoading = Boolean(userId) && loadedProfile.userId !== userId
  const profile = userId && loadedProfile.userId === userId ? loadedProfile.data : null

  // Track the signed-in session.
  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setSessionLoading(false)
    })

    // Keep this callback synchronous: Supabase recommends not awaiting other
    // Supabase calls inside it. The profile is loaded in the effect below.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setSessionLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // Load the profile (name and role) whenever the signed-in user changes.
  // The profile row is created by a database trigger at sign-up, and every
  // new user starts as an employee.
  useEffect(() => {
    if (!userId) return

    let active = true

    supabase
      .from('profiles')
      .select('id, full_name, role, department_id')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('Could not load profile:', error.message)
        setLoadedProfile({ userId, data: data ?? null })
      })

    return () => {
      active = false
    }
  }, [userId])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading: sessionLoading || profileLoading,

      signUp: ({ fullName, email, password }) =>
        supabase.auth.signUp({
          email,
          password,
          options: {
            // Read by the handle_new_user trigger to fill profiles.full_name.
            data: { full_name: fullName },
            emailRedirectTo: window.location.origin,
          },
        }),

      signIn: ({ email, password }) =>
        supabase.auth.signInWithPassword({ email, password }),

      signOut: () => supabase.auth.signOut(),
    }),
    [session, profile, sessionLoading, profileLoading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
