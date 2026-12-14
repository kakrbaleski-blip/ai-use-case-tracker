export function MissingConfig() {
  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Supabase is not configured</h1>
        <p>
          Copy <code>.env.example</code> to <code>.env</code>, fill in{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>,
          then restart <code>npm run dev</code>.
        </p>
      </div>
    </div>
  )
}
