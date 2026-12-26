import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

/**
 * Route guard for authorized personnel.
 * - No logged-in user         -> redirect to /login
 * - adminOnly and not ADMIN   -> redirect to /dashboard
 * - permission required but not granted -> redirect to /dashboard
 */
export default function ProtectedRoute({ children, adminOnly = false, permission = null, roles = null }) {
  const { user, loading, hasPermission } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="page-loader">
        <div className="page-loader__spinner" />
        <span>Verifying credentials…</span>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (adminOnly && user.role !== "ADMIN") return <Navigate to="/dashboard" replace />
  if (Array.isArray(roles) && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  if (permission && !hasPermission(permission)) return <Navigate to="/dashboard" replace />

  return children
}

export function AdminRoute({ children }) {
  return <ProtectedRoute adminOnly>{children}</ProtectedRoute>
}
