import React, { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"

export function Header({ title, subtitle }) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [timeStr, setTimeStr] = useState("")
  const [dateStr, setDateStr] = useState("")
  const [showProfile, setShowProfile] = useState(false)

  useEffect(() => {
    const update = () => {
      const now = new Date()
      const days = ["SUN","MON","TUE","WED","THU","FRI","SAT"]
      const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"]
      setDateStr(`${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]}`)
      setTimeStr(now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
    }
    update()
    const t = setInterval(update, 1000)
    return () => clearInterval(t)
  }, [])

  const getInitials = (name) => {
    if (!name) return "OP"
    const parts = name.split(/[\s_]+/)
    if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login")
  }

  return (
    <header className="topbar">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="top-actions">
        <label className="search">
          <span className="icon" aria-hidden="true">🔍</span>
          <input placeholder="Search incidents, teams, locations…" />
        </label>

        <button
          className="icon-button"
          aria-label="Notifications"
          onClick={() => navigate("/notifications")}
        >
          🔔
          <span className="alert-dot" />
        </button>

        <div className="date">
          {dateStr}
          <br />
          <strong>{timeStr}</strong>
        </div>

        <div className="profile" style={{ position: "relative" }}>
          <span onClick={() => setShowProfile((v) => !v)} style={{ cursor: "pointer" }}>
            {getInitials(user?.username)}
          </span>
          <div style={{ cursor: "pointer" }} onClick={() => navigate("/profile")}>
            <strong>{user?.username || "Operator"}</strong>
            <small>{user?.role || "Personnel"}</small>
          </div>

          {showProfile && (
            <div
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                background: "white",
                border: "1px solid #dfe5ec",
                borderRadius: 8,
                boxShadow: "0 8px 24px rgba(0,0,0,.12)",
                minWidth: 180,
                zIndex: 100,
                overflow: "hidden",
              }}
              onMouseLeave={() => setShowProfile(false)}
            >
              <button
                style={{ width: "100%", padding: "11px 16px", border: 0, background: "none", textAlign: "left", fontSize: 12, cursor: "pointer" }}
                onClick={() => { navigate("/profile"); setShowProfile(false) }}
              >
                👤 My Profile
              </button>
              <button
                style={{ width: "100%", padding: "11px 16px", border: 0, background: "none", textAlign: "left", fontSize: 12, cursor: "pointer", color: "#d93645", borderTop: "1px solid #dfe5ec" }}
                onClick={handleLogout}
              >
                ⏻ Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
