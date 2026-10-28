import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ username: "", password: "", rememberMe: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.username.trim() || !form.password) {
      setError("Username and password are required.")
      return
    }
    setError("")
    setLoading(true)
    try {
      await login(form)
      navigate("/dashboard")
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Invalid credentials"
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-bg" aria-hidden="true">
        <div className="login-bg__grid" />
        <div className="login-blob login-blob--one" />
        <div className="login-blob login-blob--two" />
        <div className="login-blob login-blob--three" />
        <div className="login-horizon" />
      </div>

      <div className="login-shell">
        {/* Brand / hero side */}
        <aside className="login-brand">
          <div className="login-brand__inner">
            <div className="login-brand__top">
              <div className="login-brand__badge">🛡</div>
              <span className="login-brand__status">
                <span className="login-brand__status-dot" aria-hidden="true" />
                All Systems Operational
              </span>
            </div>

            <div className="login-brand__eyebrow">National Emergency Operations Center</div>
            <h1 className="login-brand__title">
              National Disaster <em>Management</em>
            </h1>
            <p className="login-brand__subtitle">
              AI-powered command platform for situational awareness and coordinated emergency response.
            </p>

            <ul className="login-brand__features">
              {[
                { icon: "🤖", title: "AI-Driven Insights", desc: "Real-time predictions and resource recommendations" },
                { icon: "🗺", title: "Live Situational Map", desc: "Track incidents, teams, hospitals and shelters" },
                { icon: "🚨", title: "Coordinated Response", desc: "Unified command across rescue, medical and civil" },
              ].map(({ icon, title, desc }) => (
                <li key={title}>
                  <span className="login-brand__feature-icon">{icon}</span>
                  <div>
                    <b>{title}</b>
                    <span>{desc}</span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="login-brand__chips">
              {["Real-time WebSocket", "End-to-end Encrypted", "24/7 Operations", "Multi-agency"].map((label) => (
                <span className="login-brand__chip" key={label}>{label}</span>
              ))}
            </div>

            <div className="login-brand__helpline">
              🚨
              <span>
                Emergency Helpline: <b>112</b> · National Disaster Helpline: <b>1078</b>
              </span>
            </div>
          </div>
        </aside>

        {/* Login form panel */}
        <main className="login-panel">
          <div className={`login-card${error ? " login-card--error" : ""}`}>
            <div className="login-card__glow" aria-hidden="true" />
            <div className="login-card__orb login-card__orb--one" aria-hidden="true" />
            <div className="login-card__orb login-card__orb--two" aria-hidden="true" />

            <header className="login-card__header">
              <span className="login-card__eyebrow">🔒 Secure Access Portal</span>
              <h2>Welcome Back</h2>
              <p>Restricted to government &amp; emergency response personnel</p>
            </header>

            {error && (
              <div className="login-error" role="alert">
                ⚠ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate aria-label="Sign in form">
              <div className="login-field">
                <label htmlFor="login-username">Username</label>
                <div className="login-input-wrap">
                  <span className="login-input-icon">👤</span>
                  <input
                    id="login-username"
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    autoComplete="username"
                    placeholder="Enter your username"
                    required
                  />
                </div>
              </div>

              <div className="login-field">
                <label htmlFor="login-password">Password</label>
                <div className="login-input-wrap">
                  <span className="login-input-icon">🔒</span>
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    className="login-eye"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
              </div>

              <div className="login-options">
                <label className="login-remember">
                  <input
                    type="checkbox"
                    checked={form.rememberMe}
                    onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })}
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  className="login-forgot"
                  onClick={() => navigate("/forgot-password")}
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" className="login-submit btn" disabled={loading}>
                {loading ? (
                  <>
                    <span className="login-spinner" />
                    Signing in…
                  </>
                ) : (
                  <>Sign In Securely →</>
                )}
              </button>
            </form>

            <div className="login-divider"><span>or</span></div>

            <button
              type="button"
              className="btn secondary login-public-btn"
              onClick={() => navigate("/public-report")}
            >
              ⚠ Report Disaster (No Login Required)
            </button>

            <button
              type="button"
              className="login-track-btn"
              onClick={() => navigate("/track-report")}
            >
              🔍 Track a submitted report
            </button>
          </div>

          <footer className="login-panel__footer">
            🚨
            <span>
              Emergency Helpline: <b>112</b> · National Disaster Helpline: <b>1078</b>
            </span>
          </footer>
        </main>
      </div>
    </div>
  )
}
