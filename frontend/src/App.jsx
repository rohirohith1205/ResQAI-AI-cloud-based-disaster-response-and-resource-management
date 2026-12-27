import { lazy, Suspense } from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import { useAuth } from "./context/AuthContext"
import ProtectedRoute from "./components/ProtectedRoute"
import ErrorBoundary from "./components/ErrorBoundary"

const Login = lazy(() => import("./pages/Login"))
const Register = lazy(() => import("./pages/Register"))
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"))
const ResetPassword = lazy(() => import("./pages/ResetPassword"))
const PublicReport = lazy(() => import("./pages/PublicReport"))
const PublicTrack = lazy(() => import("./pages/PublicTrack"))
const UserDashboard = lazy(() => import("./pages/UserDashboard"))
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"))
const ReportDisaster = lazy(() => import("./pages/ReportDisaster"))
const DisasterList = lazy(() => import("./pages/DisasterList"))
const DisasterDetail = lazy(() => import("./pages/DisasterDetail"))
const MapPage = lazy(() => import("./pages/MapPage"))
const DroneMonitoring = lazy(() => import("./pages/DroneMonitoring"))
const HospitalManagement = lazy(() => import("./pages/HospitalManagement"))
const ShelterManagement = lazy(() => import("./pages/ShelterManagement"))
const VolunteerManagement = lazy(() => import("./pages/VolunteerManagement"))
const ResourceManagement = lazy(() => import("./pages/ResourceManagement"))
const NotificationCenter = lazy(() => import("./pages/NotificationCenter"))
const AuditLogPage = lazy(() => import("./pages/AuditLogPage"))
const AdvancedAnalytics = lazy(() => import("./pages/AdvancedAnalytics"))
const UserManagement = lazy(() => import("./pages/UserManagement"))
const RescueTeamManagement = lazy(() => import("./pages/RescueTeamManagement"))
const FireDepartment = lazy(() => import("./pages/FireDepartment"))
const RouteOptimization = lazy(() => import("./pages/RouteOptimization"))
const DisasterCaseStudies = lazy(() => import("./pages/DisasterCaseStudies"))
const DisasterCaseStudyDetail = lazy(() => import("./pages/DisasterCaseStudyDetail"))
const AdminControlCenter = lazy(() => import("./pages/AdminControlCenter"))
const EmergencyOperationsCenter = lazy(() => import("./pages/EmergencyOperationsCenter"))
const UserProfile = lazy(() => import("./pages/UserProfile"))
const RescueManagerDashboard = lazy(() => import("./pages/RescueManagerDashboard"))
const WarehouseManagerDashboard = lazy(() => import("./pages/WarehouseManagerDashboard"))
const HospitalManagerDashboard = lazy(() => import("./pages/HospitalManagerDashboard"))
const ShelterManagerDashboard = lazy(() => import("./pages/ShelterManagerDashboard"))

function PageLoader() {
  return (
    <div className="page-loader">
      <div className="page-loader__spinner" />
      <span>Loading module…</span>
    </div>
  )
}

function NotFound() {
  return (
    <div className="not-found">
      <div className="not-found__code">404</div>
      <h1>Sector Not Found</h1>
      <p>The command you requested does not exist in this system.</p>
      <a href="/dashboard" className="btn">Return to Command Center</a>
    </div>
  )
}

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="app-init">
        <div className="app-init__logo">
          <span>R</span>
        </div>
        <div className="app-init__spinner" />
        <p>Initializing Emergency Operations Center…</p>
      </div>
    )
  }

  const lazyPage = (element) => (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>{element}</Suspense>
    </ErrorBoundary>
  )

  return (
    <Routes>
      {/* Public – no auth required */}
      <Route path="/public-report" element={lazyPage(<PublicReport />)} />
      <Route path="/track-report" element={lazyPage(<PublicTrack />)} />
      <Route path="/forgot-password" element={user ? <Navigate to="/dashboard" /> : lazyPage(<ForgotPassword />)} />
      <Route path="/reset-password" element={lazyPage(<ResetPassword />)} />

      {/* Auth */}
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : lazyPage(<Login />)} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" /> : lazyPage(<Register />)} />

      {/* Protected pages */}
      <Route path="/dashboard" element={<ProtectedRoute permission="DASHBOARD_VIEW">{user?.role === "RESCUE_MANAGER" ? <Navigate to="/rescue-manager" replace /> : user?.role === "WAREHOUSE_MANAGER" ? <Navigate to="/warehouse-manager" replace /> : user?.role === "HOSPITAL_MANAGER" ? <Navigate to="/hospital-manager" replace /> : user?.role === "SHELTER_MANAGER" ? <Navigate to="/shelter-manager" replace /> : lazyPage(<UserDashboard />)}</ProtectedRoute>} />
      <Route path="/rescue-manager/*" element={<ProtectedRoute permission="RESCUE_OPERATION_VIEW">{lazyPage(<RescueManagerDashboard />)}</ProtectedRoute>} />
      <Route path="/warehouse-manager/*" element={<ProtectedRoute permission="RESOURCE_VIEW">{lazyPage(<WarehouseManagerDashboard />)}</ProtectedRoute>} />
      <Route path="/hospital-manager/*" element={<ProtectedRoute permission="HOSPITAL_MANAGE" roles={["HOSPITAL_MANAGER", "ADMIN"]}>{lazyPage(<HospitalManagerDashboard />)}</ProtectedRoute>} />
      <Route path="/shelter-manager/*" element={<ProtectedRoute permission="SHELTER_MANAGE" roles={["SHELTER_MANAGER", "ADMIN"]}>{lazyPage(<ShelterManagerDashboard />)}</ProtectedRoute>} />
      <Route path="/disasters" element={<ProtectedRoute permission="DISASTER_VIEW">{lazyPage(<DisasterList />)}</ProtectedRoute>} />
      <Route path="/disasters/:id" element={<ProtectedRoute permission="DISASTER_VIEW">{lazyPage(<DisasterDetail />)}</ProtectedRoute>} />
      <Route path="/report" element={<ProtectedRoute permission="DISASTER_CREATE">{lazyPage(<ReportDisaster />)}</ProtectedRoute>} />
      <Route path="/admin/disasters" element={<ProtectedRoute permission="DISASTER_VIEW">{lazyPage(<AdminDashboard />)}</ProtectedRoute>} />
      <Route path="/admin/eoc" element={<ProtectedRoute permission="SETTINGS_MANAGE">{lazyPage(<EmergencyOperationsCenter />)}</ProtectedRoute>} />
      <Route path="/map" element={<ProtectedRoute permission="MAP_VIEW">{lazyPage(<MapPage />)}</ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute permission="NOTIFICATION_VIEW">{lazyPage(<NotificationCenter />)}</ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute permission="PROFILE_VIEW">{lazyPage(<UserProfile />)}</ProtectedRoute>} />
      <Route path="/route-optimization" element={<ProtectedRoute permission="ROUTE_VIEW">{lazyPage(<RouteOptimization />)}</ProtectedRoute>} />
      <Route path="/case-studies" element={<ProtectedRoute permission="CASE_STUDY_VIEW">{lazyPage(<DisasterCaseStudies />)}</ProtectedRoute>} />
      <Route path="/case-studies/:disasterId" element={<ProtectedRoute permission="CASE_STUDY_VIEW">{lazyPage(<DisasterCaseStudyDetail />)}</ProtectedRoute>} />
      <Route path="/drones" element={<ProtectedRoute permission="DRONE_MANAGE">{lazyPage(<DroneMonitoring />)}</ProtectedRoute>} />
      <Route path="/hospitals" element={<ProtectedRoute permission="HOSPITAL_MANAGE">{lazyPage(<HospitalManagement />)}</ProtectedRoute>} />
      <Route path="/shelters" element={<ProtectedRoute permission="SHELTER_MANAGE">{lazyPage(<ShelterManagement />)}</ProtectedRoute>} />
      <Route path="/volunteers" element={<ProtectedRoute permission="VOLUNTEER_MANAGE">{lazyPage(<VolunteerManagement />)}</ProtectedRoute>} />
      <Route path="/resources" element={<ProtectedRoute permission="RESOURCE_VIEW">{lazyPage(<ResourceManagement />)}</ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute permission="USER_MANAGE">{lazyPage(<UserManagement />)}</ProtectedRoute>} />
      <Route path="/rescue-teams" element={<ProtectedRoute permission="RESCUE_TEAM_MANAGE">{lazyPage(<RescueTeamManagement />)}</ProtectedRoute>} />
      <Route path="/fire-department" element={<ProtectedRoute permission="RESCUE_TEAM_VIEW">{lazyPage(<FireDepartment />)}</ProtectedRoute>} />
      <Route path="/audit-logs" element={<ProtectedRoute permission="AUDIT_VIEW">{lazyPage(<AuditLogPage />)}</ProtectedRoute>} />
      <Route path="/analytics" element={<ProtectedRoute permission="ANALYTICS_VIEW">{lazyPage(<AdvancedAnalytics />)}</ProtectedRoute>} />
      <Route path="/admin-control" element={<ProtectedRoute permission="SETTINGS_MANAGE">{lazyPage(<AdminControlCenter />)}</ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute permission="SETTINGS_MANAGE">{lazyPage(<AdminControlCenter />)}</ProtectedRoute>} />

      <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Navigate to="/login" />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
