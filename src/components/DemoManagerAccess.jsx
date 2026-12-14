const demoEmail = import.meta.env.VITE_DEMO_MANAGER_EMAIL?.trim()
const demoPassword = import.meta.env.VITE_DEMO_MANAGER_PASSWORD

// Shown on the login page for graders. Values come from the environment
// (.env locally, Netlify env vars in production); hidden if either is blank.
export function DemoManagerAccess({ onUse }) {
  if (!demoEmail || !demoPassword) return null

  return (
    <section className="card demo-access" aria-labelledby="demo-manager-heading">
      <h2 id="demo-manager-heading">Demo manager</h2>
      <p className="muted small">A dedicated demo account with the manager role, for reviewing the app.</p>
      <dl>
        <dt>Email</dt>
        <dd><code>{demoEmail}</code></dd>
        <dt>Password</dt>
        <dd><code>{demoPassword}</code></dd>
      </dl>
      <button type="button" className="button secondary"
        onClick={() => onUse({ email: demoEmail, password: demoPassword })}>
        Fill in login form
      </button>
    </section>
  )
}
