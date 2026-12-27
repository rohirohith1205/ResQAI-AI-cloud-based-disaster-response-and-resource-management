import React from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useWebSocket } from "../../context/WebSocketContext"

const nav = [
  { path: "/dashboard", label: "Overview", icon: "▥" },
  { path: "/map", label: "Live Disaster Map", icon: "◈" },
  { path: "/disasters", label: "Disaster Reports", icon: "!" },
  { path: "/resources", label: "Resource Management", icon: "⊞" },
  { path: "/rescue-teams", label: "Rescue Operations", icon: "↗" },
  { path: "/route-optimization", label: "Route Planning", icon: "⌁" },
]

const secondary = [
  { path: "/hospitals", label: "Hospital Management", icon: "+" },
  { path: "/shelters", label: "Shelter Management", icon: "⌂" },
  { path: "/fire-department", label: "Fire Department", icon: "∆" },
  { path: "/volunteers", label: "Volunteer Management", icon: "○" },
  { path: "/case-studies", label: "Disaster Case Studies", icon: "◫" },
  { path: "/notifications", label: "Alerts", icon: "!" },
  { path: "/analytics", label: "Analytics", icon: "▥" },
  { path: "/users", label: "User Management", icon: "♙" },
  { path: "/settings", label: "Settings", icon: "⚙" },
]

export default function Sidebar({ pendingCount = 0 }) {
  const navigate = useNavigate()
  const location = useLocation()
  const ws = useWebSocket()
  const isOnline = ws?.connected ?? true

  const isActive = (path) => {
    if (path === "/disasters" && location.pathname.startsWith("/disasters")) return true
    if (path === "/case-studies" && location.pathname.startsWith("/case-studies")) return true
    return location.pathname === path
  }

  return (
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate("/dashboard")}>
        <span className="brand-mark">R</span>
        <span>
          ResQ <b>AI</b>
          <small>Emergency Operations</small>
        </span>
      </button>

      <nav>
        <small className="nav-label">COMMAND CENTER</small>
        {nav.map((item) => (
          <button
            key={item.path}
            className={isActive(item.path) ? "active" : ""}
            onClick={() => navigate(item.path)}
          >
            <span className="icon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ))}

        <small className="nav-label">OPERATIONS</small>
        {secondary.map((item) => (
          <button
            key={item.label}
            className={isActive(item.path) ? "active" : ""}
            onClick={() => navigate(item.path)}
          >
            <span className="icon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="system">
        <span
          className="live-dot"
          style={{
            background: isOnline ? "#2ac88c" : "#e53e3e",
            boxShadow: isOnline ? "0 0 0 4px #1c4b45" : "0 0 0 4px #4b1c1c",
          }}
        />
        <div>
          <strong>{isOnline ? "All systems operational" : "Reconnecting…"}</strong>
          <small>{isOnline ? "Last sync 20 sec ago" : "Using cached data"}</small>
        </div>
      </div>
    </aside>
  )
}
export { Sidebar }
