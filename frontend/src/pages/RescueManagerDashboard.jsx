import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControl, InputLabel, MenuItem, Paper, Select, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography
} from '@mui/material'
import DashboardIcon from '@mui/icons-material/Dashboard'
import GroupsIcon from '@mui/icons-material/Groups'
import AssignmentIcon from '@mui/icons-material/Assignment'
import InventoryIcon from '@mui/icons-material/Inventory'
import HistoryIcon from '@mui/icons-material/History'
import NotificationsIcon from '@mui/icons-material/Notifications'
import SettingsIcon from '@mui/icons-material/Settings'
import LogoutIcon from '@mui/icons-material/Logout'
import RefreshIcon from '@mui/icons-material/Refresh'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import RouteIcon from '@mui/icons-material/AltRoute'
import { useAuth } from '../context/AuthContext'
import MapView from '../components/MapView'
import EmptyState from '../components/EmptyState'
import {
  disasterApi, hospitalApi, missionApi, notificationApi, rescueTeamApi,
  resourceRequestApi, routeApi, shelterApi, userApi, warehouseApi
} from '../services/api'
import toast from 'react-hot-toast'

const navItems = [
  { key: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { key: 'teams', label: 'Rescue Teams', icon: GroupsIcon },
  { key: 'operations', label: 'Assigned Operations', icon: AssignmentIcon },
  { key: 'resources', label: 'Resource Requests', icon: InventoryIcon },
  { key: 'history', label: 'Operation History', icon: HistoryIcon },
  { key: 'notifications', label: 'Notifications', icon: NotificationsIcon },
  { key: 'settings', label: 'Settings', icon: SettingsIcon },
]

const activeStatuses = new Set(['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'EN_ROUTE_TO_DESTINATION', 'ARRIVAL_REPORTED', 'ARRIVAL_CONFIRMED'])
const rows = response => Array.isArray(response?.data) ? response.data : Array.isArray(response?.data?.content) ? response.data.content : []
const timeText = value => value ? new Date(value).toLocaleString() : 'Not recorded'
const destinationLabel = mission => mission?.destinationName || 'Not selected'

function parsePlan(mission) {
  try { return mission?.dispatchPlan ? JSON.parse(mission.dispatchPlan) : {} } catch { return {} }
}

function routePoints(route) {
  const points = route?.selectedRoute?.geometry || route?.route || []
  return Array.isArray(points) ? points.map(point => [Number(point[0]), Number(point[1])]) : []
}

function routeLegsFromMission(mission) {
  const plan = parsePlan(mission)
  if (Array.isArray(plan.routes)) {
    return plan.routes.map((route, index) => ({
      points: route.geometry || route.points || (index === plan.routes.length - 1 ? plan.routeGeometry : []),
      color: index === 0 ? '#15806d' : '#dc7a3d',
      weight: index === plan.routes.length - 1 ? 5 : 3,
      popup: { title: route.label || 'Planned route', body: `${route.distanceKm || 0} km · ${route.etaMinutes || 0} min` }
    })).filter(route => route.points?.length)
  }
  return plan.routeGeometry?.length ? [{ points: plan.routeGeometry, color: '#15806d', weight: 5 }] : []
}

function storedLegPoints(route) {
  const points = route?.geometry || route?.points || []
  return Array.isArray(points) ? points.map(point => [Number(point[0]), Number(point[1])]) : []
}

function StatusChip({ status }) {
  const color = status === 'COMPLETED' || status === 'RESOLVED' || status === 'ARRIVAL_CONFIRMED' ? 'success'
    : status === 'CANCELLED' ? 'default'
      : status === 'ARRIVAL_REPORTED' ? 'warning'
        : status === 'EN_ROUTE_TO_DESTINATION' || status === 'IN_PROGRESS' ? 'info' : 'primary'
  const label = status === 'COMPLETED' ? 'RESOLVED' : (status || 'UNKNOWN').replaceAll('_', ' ')
  return <Chip size="small" label={label} color={color} variant={status === 'PENDING' ? 'outlined' : 'filled'} />
}

function Metric({ label, value, accent }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, minHeight: 92, borderTop: '3px solid', borderTopColor: accent, borderRadius: 1 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="h4" fontWeight={750} sx={{ mt: 0.4 }}>{value}</Typography>
    </Paper>
  )
}

function OperationsTable({ operations, onOpen, onAcknowledge, busyId }) {
  if (!operations.length) return <EmptyState title="No assigned operations" message="Admin-assigned rescue operations will appear here." />
  return (
    <TableContainer>
      <Table size="small">
        <TableHead><TableRow>
          <TableCell>Operation</TableCell><TableCell>Incident</TableCell><TableCell>Severity</TableCell>
          <TableCell>Team</TableCell><TableCell>Destination</TableCell><TableCell>Assigned</TableCell>
          <TableCell>Status</TableCell><TableCell align="right">Actions</TableCell>
        </TableRow></TableHead>
        <TableBody>
          {operations.map(operation => (
            <TableRow key={operation.id} hover>
              <TableCell><Typography fontWeight={700} variant="body2">{operation.missionCode || `OP-${operation.id}`}</Typography></TableCell>
              <TableCell>{operation.disasterType || operation.disasterName || `Incident ${operation.disasterId}`}<Typography display="block" variant="caption" color="text.secondary">{operation.disasterLocation}</Typography></TableCell>
              <TableCell>{operation.disasterSeverity || operation.priority || '—'}</TableCell>
              <TableCell>{operation.teamName || `Team ${operation.teamId}`}</TableCell>
              <TableCell>{destinationLabel(operation)}</TableCell>
              <TableCell>{timeText(operation.createdAt)}</TableCell>
              <TableCell><StatusChip status={operation.status} /></TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                {!operation.acknowledgedAt && !['COMPLETED', 'CANCELLED'].includes(operation.status) && (
                  <Button size="small" disabled={busyId === operation.id} onClick={() => onAcknowledge(operation)}>
                    {busyId === operation.id ? 'Saving…' : 'Acknowledge'}
                  </Button>
                )}
                <Button size="small" onClick={() => onOpen(operation)}>View</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

export default function RescueManagerDashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const routeParts = location.pathname.replace(/^\/rescue-manager\/?/, '').split('/').filter(Boolean)
  const section = routeParts[0] || 'dashboard'
  const operationId = section === 'operations' ? routeParts[1] : null
  const [operations, setOperations] = useState([])
  const [teams, setTeams] = useState([])
  const [teamAvailability, setTeamAvailability] = useState([])
  const [teamLocations, setTeamLocations] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [shelters, setShelters] = useState([])
  const [notifications, setNotifications] = useState([])
  const [events, setEvents] = useState([])
  const [operationEvents, setOperationEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [search, setSearch] = useState('')
  const [teamFilter, setTeamFilter] = useState('ALL')
  const [historyDestinationFilter, setHistoryDestinationFilter] = useState('ALL')
  const [selectedTeam, setSelectedTeam] = useState(null)
  const [selectedMission, setSelectedMission] = useState(null)
  const [incident, setIncident] = useState(null)
  const [teamDetail, setTeamDetail] = useState(null)
  const [destinationType, setDestinationType] = useState('HOSPITAL')
  const [destinationId, setDestinationId] = useState('')
  const [routeData, setRouteData] = useState(null)
  const [routeBusy, setRouteBusy] = useState(false)
  const [arrivalDialog, setArrivalDialog] = useState(false)
  const [arrivedAt, setArrivedAt] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16))

  const refresh = async () => {
    setLoading(true)
    setPageError('')
    const [opsRes, teamsRes, availabilityRes, teamLocationsRes, hospitalsRes, sheltersRes, notificationsRes] = await Promise.allSettled([
      missionApi.getManagerOperations(), rescueTeamApi.getAll(), rescueTeamApi.getAvailabilityOverview(), rescueTeamApi.getLatestLocations(),
      hospitalApi.getAll(), shelterApi.getAll(), notificationApi.getAll()
    ])
    const failed = [opsRes, teamsRes].some(result => result.status === 'rejected')
    if (failed) setPageError('Some operations data could not be loaded. Use Refresh to try again.')
    const missionRows = opsRes.status === 'fulfilled' ? rows(opsRes.value) : []
    setOperations(missionRows)
    setTeams(teamsRes.status === 'fulfilled' ? rows(teamsRes.value) : [])
    setTeamAvailability(availabilityRes.status === 'fulfilled' ? rows(availabilityRes.value) : [])
    setTeamLocations(teamLocationsRes.status === 'fulfilled' ? rows(teamLocationsRes.value) : [])
    setHospitals(hospitalsRes.status === 'fulfilled' ? rows(hospitalsRes.value) : [])
    setShelters(sheltersRes.status === 'fulfilled' ? rows(sheltersRes.value) : [])
    setNotifications(notificationsRes.status === 'fulfilled' ? rows(notificationsRes.value) : [])
    const recentEvents = await Promise.allSettled(missionRows.slice(0, 10).map(operation => missionApi.getEvents(operation.id)))
    setEvents(recentEvents.flatMap(result => result.status === 'fulfilled' ? rows(result.value) : []).slice(0, 10))
    setLoading(false)
  }

  useEffect(() => { refresh() }, [])

  useEffect(() => {
    if (!operationId) {
      setSelectedMission(null)
      setIncident(null)
      setTeamDetail(null)
      setOperationEvents([])
      return
    }
    let cancelled = false
    const operation = operations.find(item => String(item.id) === String(operationId))
    if (operation) setSelectedMission(operation)
    missionApi.getById(operationId).then(response => {
      if (!cancelled) setSelectedMission(response.data)
    }).catch(() => {
      if (!cancelled) setSelectedMission(operation || null)
    })
    if (operation?.disasterId) disasterApi.getById(operation.disasterId).then(response => { if (!cancelled) setIncident(response.data) }).catch(() => { if (!cancelled) setIncident(null) })
    if (operation?.teamId) rescueTeamApi.getById(operation.teamId).then(response => { if (!cancelled) setTeamDetail(response.data) }).catch(() => { if (!cancelled) setTeamDetail(null) })
    missionApi.getEvents(operationId).then(response => { if (!cancelled) setOperationEvents(rows(response)) }).catch(() => { if (!cancelled) setOperationEvents([]) })
    return () => { cancelled = true }
  }, [operationId, operations])

  const pendingAcknowledgements = useMemo(() => operations.filter(item => !item.acknowledgedAt && activeStatuses.has(item.status)), [operations])
  const activeOperations = useMemo(() => operations.filter(item => activeStatuses.has(item.status)), [operations])
  const completedOperations = useMemo(() => operations.filter(item => item.status === 'COMPLETED'), [operations])
  const availabilityByTeam = useMemo(() => new Map(teamAvailability.map(item => [String(item.teamId), item])), [teamAvailability])
  const availableTeams = useMemo(() => teamAvailability.length
    ? teamAvailability.filter(team => team.deployable)
    : teams.filter(team => String(team.status || '').toUpperCase() === 'AVAILABLE'), [teams, teamAvailability])
  const onMissionTeams = useMemo(() => teams.filter(team => ['ON_MISSION', 'DEPLOYED'].includes(String(team.status || '').toUpperCase())), [teams])
  const matchingTeams = useMemo(() => teams.filter(team => {
    const term = search.trim().toLowerCase()
    const text = [team.id, team.teamName, team.specialty, team.location, team.teamLeader, team.status, team.equipment, team.vehicles].join(' ').toLowerCase()
    return (!term || text.includes(term)) && (teamFilter === 'ALL' || String(team.status).toUpperCase() === teamFilter)
  }), [teams, search, teamFilter])
  const matchingOperations = useMemo(() => operations.filter(operation => {
    const term = search.trim().toLowerCase()
    const text = [operation.missionCode, operation.disasterType, operation.disasterName, operation.disasterLocation,
      operation.teamName, operation.destinationName, operation.status, operation.disasterSeverity].join(' ').toLowerCase()
    return (!term || text.includes(term)) && (teamFilter === 'ALL' || operation.status === teamFilter)
  }), [operations, search, teamFilter])
  const historyRows = useMemo(() => completedOperations.filter(operation => {
    const term = search.trim().toLowerCase()
    const matchesText = !term || [operation.missionCode, operation.disasterName, operation.disasterLocation, operation.teamName,
      operation.destinationName, operation.disasterType].join(' ').toLowerCase().includes(term)
    return matchesText && (historyDestinationFilter === 'ALL' || operation.destinationType === historyDestinationFilter)
  }), [completedOperations, search, historyDestinationFilter])

  const mapLocations = useMemo(() => {
    const locations = []
    const incidentIds = new Set()
    operations.filter(item => activeStatuses.has(item.status)).forEach(item => {
      if (!incidentIds.has(item.disasterId) && Number.isFinite(Number(item.disasterLatitude)) && Number.isFinite(Number(item.disasterLongitude))
        && !(Number(item.disasterLatitude) === 0 && Number(item.disasterLongitude) === 0)) {
        incidentIds.add(item.disasterId)
        locations.push({ entityType: 'INCIDENT', entityId: item.disasterId, name: item.disasterType || item.disasterName,
          latitude: item.disasterLatitude, longitude: item.disasterLongitude, status: item.status, markerColor: 'red', severity: item.disasterSeverity })
      }
    })
    const liveByTeam = new Map(teamLocations.map(item => [String(item.teamId), item]))
    teams.forEach(team => {
      const live = liveByTeam.get(String(team.id))
      const latitude = live?.latitude ?? team.latitude
      const longitude = live?.longitude ?? team.longitude
      if (Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) && !(Number(latitude) === 0 && Number(longitude) === 0)) {
        locations.push({ entityType: 'RESCUE_TEAM', entityId: team.id, name: team.teamName, latitude, longitude,
          status: team.status, markerColor: team.status === 'AVAILABLE' ? 'green' : 'orange' })
      }
    })
    hospitals.filter(item => Number(item.latitude) !== 0 || Number(item.longitude) !== 0).forEach(item => locations.push({ entityType: 'HOSPITAL', entityId: item.id, name: item.name,
      latitude: item.latitude, longitude: item.longitude, status: `${item.availableBeds ?? 0} beds`, markerColor: 'blue' }))
    shelters.filter(item => Number(item.latitude) !== 0 || Number(item.longitude) !== 0).forEach(item => locations.push({ entityType: 'SHELTER', entityId: item.id, name: item.name,
      latitude: item.latitude, longitude: item.longitude, status: `${item.occupancy ?? 0}/${item.capacity ?? 0} occupied`, markerColor: 'teal' }))
    return locations
  }, [operations, teams, teamLocations, hospitals, shelters])

  const selectedOperation = selectedMission || operations.find(item => String(item.id) === String(operationId))
  const facilityRows = destinationType === 'HOSPITAL' ? hospitals : shelters
  const dashboardRoutes = useMemo(() => operations.filter(item => activeStatuses.has(item.status)).flatMap(routeLegsFromMission), [operations])
  const routePlan = useMemo(() => parsePlan(selectedOperation), [selectedOperation])
  const plannedRouteRows = Array.isArray(routePlan.routes) ? routePlan.routes : []
  const teamIncidentPlan = plannedRouteRows.find(route => /team.*incident/i.test(route.label || ''))
  const incidentFacilityPlan = plannedRouteRows.find((route, index) => index > 0 && /incident/i.test(route.label || ''))
    || plannedRouteRows.find(route => /incident/i.test(route.label || '') && !/team/i.test(route.label || ''))
  const storedTeamIncidentPoints = storedLegPoints(teamIncidentPlan)
  const storedIncidentFacilityPoints = storedLegPoints(incidentFacilityPlan).length
    ? storedLegPoints(incidentFacilityPlan) : storedLegPoints({ geometry: routePlan.routeGeometry })
  const destinationFacility = selectedOperation?.destinationType === 'HOSPITAL'
    ? hospitals.find(item => String(item.id) === String(selectedOperation.destinationId))
    : selectedOperation?.destinationType === 'SHELTER'
      ? shelters.find(item => String(item.id) === String(selectedOperation.destinationId))
      : null
  const activeFacility = destinationFacility || (destinationId ? facilityRows.find(item => String(item.id) === String(destinationId)) : null)
  const activeFacilityType = destinationFacility ? selectedOperation?.destinationType : destinationType
  const isAcknowledged = Boolean(selectedOperation?.acknowledgedAt)
  const isBeforeRescueStart = isAcknowledged && ['PENDING', 'ASSIGNED'].includes(selectedOperation?.status)
  const isRescueStarted = ['IN_PROGRESS', 'EN_ROUTE_TO_DESTINATION', 'ARRIVAL_REPORTED', 'ARRIVAL_CONFIRMED', 'COMPLETED'].includes(selectedOperation?.status)
  const [teamIncidentPoints, setTeamIncidentPoints] = useState([])
  const [incidentFacilityPoints, setIncidentFacilityPoints] = useState([])
  const [routeMapLoading, setRouteMapLoading] = useState(false)
  const [routeMapError, setRouteMapError] = useState('')

  useEffect(() => {
    let cancelled = false
    setRouteMapError('')

    if (!selectedOperation || !isAcknowledged) {
      setTeamIncidentPoints([])
      setIncidentFacilityPoints([])
      setRouteMapLoading(false)
      return () => { cancelled = true }
    }

    const team = teamDetail || teams.find(item => String(item.id) === String(selectedOperation.teamId))
    const liveLocation = teamLocations.find(item => String(item.teamId) === String(selectedOperation.teamId))
    const teamOrigin = {
      latitude: Number(liveLocation?.latitude ?? team?.latitude),
      longitude: Number(liveLocation?.longitude ?? team?.longitude)
    }
    const incidentPoint = { latitude: Number(selectedOperation.disasterLatitude), longitude: Number(selectedOperation.disasterLongitude) }
    const validPoint = point => Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
      && Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180
      && !(point.latitude === 0 && point.longitude === 0)

    if (isBeforeRescueStart) {
      setIncidentFacilityPoints([])
      if (storedTeamIncidentPoints.length >= 2) {
        setTeamIncidentPoints(storedTeamIncidentPoints)
        setRouteMapLoading(false)
        return () => { cancelled = true }
      }
      setTeamIncidentPoints([])
      if (!validPoint(teamOrigin) || !validPoint(incidentPoint)) {
        setRouteMapLoading(false)
        return () => { cancelled = true }
      }
      setRouteMapLoading(true)
      routeApi.calculate({
        start: teamOrigin,
        end: incidentPoint,
        mode: 'fastest',
        profile: 'driving-car',
        emergencyMode: true,
        avoidRoadClosures: true,
        alternativesCount: 0
      }).then(response => {
        if (cancelled) return
        const points = routePoints(response.data)
        if (points.length < 2) {
          setRouteMapError('The routing service returned no geometry for the team-to-incident route.')
          return
        }
        setTeamIncidentPoints(points)
      }).catch(() => {
        if (!cancelled) setRouteMapError('Could not calculate the team-to-incident route.')
      }).finally(() => { if (!cancelled) setRouteMapLoading(false) })
      return () => { cancelled = true }
    }

    if (isRescueStarted) {
      setTeamIncidentPoints([])
      const calculatedLeg = routeData?.legs?.at(-1)?.geometry
      if (Array.isArray(calculatedLeg) && calculatedLeg.length >= 2) {
        setIncidentFacilityPoints(calculatedLeg)
        setRouteMapLoading(false)
        return () => { cancelled = true }
      }
      if (selectedOperation?.destinationId && storedIncidentFacilityPoints.length >= 2) {
        setIncidentFacilityPoints(storedIncidentFacilityPoints)
        setRouteMapLoading(false)
        return () => { cancelled = true }
      }
      setIncidentFacilityPoints([])
      if (!activeFacility) {
        setRouteMapLoading(false)
        return () => { cancelled = true }
      }
      const facilityPoint = { latitude: Number(activeFacility.latitude), longitude: Number(activeFacility.longitude) }
      if (!validPoint(incidentPoint) || !validPoint(facilityPoint)) {
        setRouteMapLoading(false)
        return () => { cancelled = true }
      }
      setRouteMapLoading(true)
      routeApi.calculate({
        start: incidentPoint,
        end: facilityPoint,
        mode: 'fastest',
        profile: 'driving-car',
        emergencyMode: true,
        avoidRoadClosures: true,
        alternativesCount: 0
      }).then(response => {
        if (cancelled) return
        const points = routePoints(response.data)
        if (points.length < 2) {
          setRouteMapError('The routing service returned no geometry for the incident-to-destination route.')
          return
        }
        setIncidentFacilityPoints(points)
      }).catch(() => {
        if (!cancelled) setRouteMapError('Could not calculate the incident-to-destination route.')
      }).finally(() => { if (!cancelled) setRouteMapLoading(false) })
      return () => { cancelled = true }
    }

    return () => { cancelled = true }
  }, [selectedOperation?.id, selectedOperation?.status, selectedOperation?.acknowledgedAt,
    selectedOperation?.destinationId, selectedOperation?.destinationType,
    selectedOperation?.disasterLatitude, selectedOperation?.disasterLongitude, selectedOperation?.teamId,
    isAcknowledged, isBeforeRescueStart, isRescueStarted,
    activeFacility, teamDetail, teams, teamLocations, storedTeamIncidentPoints, storedIncidentFacilityPoints, routeData])

  const handleOpen = operation => navigate(`/rescue-manager/operations/${operation.id}`)

  const updateOperation = async (operation, request) => {
    setBusyId(operation.id)
    try {
      const response = await request()
      setOperations(current => current.map(item => item.id === operation.id ? response.data : item))
      if (selectedMission?.id === operation.id) setSelectedMission(response.data)
      toast.success('Operation updated')
      await refresh()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation update failed')
    } finally { setBusyId(null) }
  }

  const acknowledge = operation => updateOperation(operation, () => missionApi.acknowledge(operation.id))

  const calculateRoute = async () => {
    const mission = selectedOperation
    const team = teamDetail || teams.find(item => item.id === mission?.teamId)
    const liveLocation = teamLocations.find(item => String(item.teamId) === String(team?.id))
    const teamOrigin = team ? { ...team, latitude: liveLocation?.latitude ?? team.latitude, longitude: liveLocation?.longitude ?? team.longitude } : null
    const facility = facilityRows.find(item => String(item.id) === String(destinationId))
    if (!mission || !facility || !teamOrigin || !mission.disasterLatitude || !mission.disasterLongitude) {
      toast.error('The operation, team, incident, and destination need valid details before routing.')
      return
    }
    setRouteBusy(true)
    setRouteData(null)
    try {
      const responseLegs = await Promise.all([
        routeApi.calculate({ start: { latitude: Number(teamOrigin.latitude), longitude: Number(teamOrigin.longitude) },
          end: { latitude: Number(mission.disasterLatitude), longitude: Number(mission.disasterLongitude) },
          mode: 'fastest', emergencyMode: true, avoidRoadClosures: true, alternativesCount: 0 }),
        routeApi.calculate({ start: { latitude: Number(mission.disasterLatitude), longitude: Number(mission.disasterLongitude) },
          end: { latitude: Number(facility.latitude), longitude: Number(facility.longitude) },
          mode: 'fastest', emergencyMode: true, avoidRoadClosures: true, alternativesCount: 0 })
      ])
      const legs = responseLegs.map((response, index) => ({
        label: index === 0 ? 'Team to incident' : `Incident to ${destinationType.toLowerCase()}`,
        geometry: routePoints(response.data), provider: response.data.provider,
        fallback: Boolean(response.data.fallback), distanceKm: Number(response.data.totalDistanceKm || 0),
        etaMinutes: Number(response.data.totalTimeMinutes || 0), routeStatus: response.data.routeStatus
      }))
      if (legs.some(leg => !leg.geometry.length)) throw new Error('The routing service returned no geometry for one or more route legs.')
      setRouteData({ legs, facility, distanceKm: legs.reduce((sum, leg) => sum + leg.distanceKm, 0), etaMinutes: legs.reduce((sum, leg) => sum + leg.etaMinutes, 0) })
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Route calculation failed')
    } finally { setRouteBusy(false) }
  }

  const saveDestination = async () => {
    if (!routeData || !selectedOperation) return
    const plan = {
      schemaVersion: 1,
      routeType: 'RESCUE_OPERATION',
      routeGeometry: routeData.legs.at(-1)?.geometry || [],
      destination: { type: destinationType, id: routeData.facility.id, name: routeData.facility.name,
        address: routeData.facility.address, latitude: Number(routeData.facility.latitude), longitude: Number(routeData.facility.longitude) },
      routes: routeData.legs,
      distanceKm: routeData.distanceKm,
      etaMinutes: routeData.etaMinutes
    }
    await updateOperation(selectedOperation, () => missionApi.selectDestination(selectedOperation.id, {
      type: destinationType, id: routeData.facility.id, dispatchPlan: JSON.stringify(plan)
    }))
    setRouteData(null)
  }

  const reportArrival = async () => {
    if (!selectedOperation || !arrivedAt) return
    await updateOperation(selectedOperation, () => missionApi.reportArrival(selectedOperation.id, arrivedAt.length === 16 ? `${arrivedAt}:00` : arrivedAt))
    setArrivalDialog(false)
  }

  const markRead = async notification => {
    try {
      await notificationApi.markAsRead(notification.id)
      setNotifications(current => current.map(item => item.id === notification.id ? { ...item, read: true } : item))
    } catch { toast.error('Could not update notification') }
  }

  const pageTitle = section === 'teams' ? 'Rescue Teams' : section === 'operations' ? (operationId ? 'Operation Workspace' : 'Assigned Operations')
    : section === 'resources' ? 'Resource Requests' : section === 'history' ? 'Operation History'
      : section === 'notifications' ? 'Notifications' : section === 'settings' ? 'Settings' : 'Rescue Manager Dashboard'

  const renderDashboard = () => (
    <Stack spacing={2.25}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)', xl: 'repeat(6, 1fr)' }, gap: 1.25 }}>
        <Metric label="Total Rescue Teams" value={teams.length} accent="primary.main" />
        <Metric label="Available Teams" value={availableTeams.length} accent="success.main" />
        <Metric label="Teams on Mission" value={onMissionTeams.length} accent="warning.main" />
        <Metric label="Pending Acknowledgements" value={pendingAcknowledgements.length} accent="error.main" />
        <Metric label="Active Operations" value={activeOperations.length} accent="info.main" />
        <Metric label="Completed Operations" value={completedOperations.length} accent="success.dark" />
      </Box>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Box><Typography variant="h6" fontWeight={700}>Operations Map</Typography><Typography variant="body2" color="text.secondary">Incidents, teams, facilities, and saved routes</Typography></Box>
          <Button size="small" startIcon={<RefreshIcon />} onClick={refresh}>Refresh</Button>
        </Stack>
        <MapView locations={mapLocations} routes={dashboardRoutes} fitToRoutes height="390px" />
      </Paper>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', xl: 'minmax(0, 1.6fr) minmax(320px, .8fr)' }, gap: 2 }}>
        <Paper variant="outlined" sx={{ p: 2, minWidth: 0, borderRadius: 1 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="h6" fontWeight={700}>Active Operations</Typography>
            <Button size="small" onClick={() => navigate('/rescue-manager/operations')}>View all</Button>
          </Stack>
          <OperationsTable operations={activeOperations.slice(0, 6)} onOpen={handleOpen} onAcknowledge={acknowledge} busyId={busyId} />
        </Paper>
        <Stack spacing={2}>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Pending Acknowledgements</Typography>
            {pendingAcknowledgements.length ? pendingAcknowledgements.slice(0, 4).map(operation => (
              <Stack key={operation.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
                <Box sx={{ minWidth: 0 }}><Typography variant="body2" fontWeight={700}>{operation.missionCode}</Typography><Typography variant="caption" color="text.secondary">{operation.disasterName}</Typography></Box>
                <Button size="small" onClick={() => acknowledge(operation)} disabled={busyId === operation.id}>Acknowledge</Button>
              </Stack>
            )) : <Typography variant="body2" color="text.secondary">No pending acknowledgements.</Typography>}
          </Paper>
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Rescue Team Availability</Typography>
            {teams.slice(0, 6).map(team => (
              <Stack key={team.id} direction="row" justifyContent="space-between" alignItems="center" sx={{ py: .75, borderTop: '1px solid', borderColor: 'divider' }}>
                <Box><Typography variant="body2" fontWeight={600}>{team.teamName}</Typography><Typography variant="caption" color="text.secondary">{team.specialty || 'General response'}</Typography></Box>
                <StatusChip status={team.status} />
              </Stack>
            ))}
          </Paper>
        </Stack>
      </Box>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
        <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Recent Activities</Typography>
        {events.length ? events.slice(0, 6).map(event => (
          <Stack key={event.id} direction="row" spacing={1.5} alignItems="baseline" sx={{ py: .85, borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 145 }}>{timeText(event.occurredAt)}</Typography>
            <Typography variant="body2">{event.message}</Typography>
          </Stack>
        )) : <Typography variant="body2" color="text.secondary">No operation activity recorded yet.</Typography>}
      </Paper>
    </Stack>
  )

  const renderTeams = () => (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
        <TextField size="small" fullWidth label="Search teams" value={search} onChange={event => setSearch(event.target.value)} />
        <FormControl size="small" sx={{ minWidth: 190 }}><InputLabel>Status</InputLabel>
          <Select value={teamFilter} label="Status" onChange={event => setTeamFilter(event.target.value)}>
            <MenuItem value="ALL">All statuses</MenuItem><MenuItem value="AVAILABLE">Available</MenuItem>
            <MenuItem value="STANDING_BY">Standing by</MenuItem><MenuItem value="ON_MISSION">On mission</MenuItem>
            <MenuItem value="OFF_DUTY">Off duty</MenuItem>
          </Select>
        </FormControl>
      </Stack>
      <Paper variant="outlined" sx={{ borderRadius: 1 }}>
        {matchingTeams.length ? <TableContainer><Table size="small"><TableHead><TableRow>
          <TableCell>Team</TableCell><TableCell>Type / Skills</TableCell><TableCell>Current location</TableCell>
          <TableCell>Team size</TableCell><TableCell>Vehicles & equipment</TableCell><TableCell>Current operation</TableCell><TableCell>Status</TableCell><TableCell />
        </TableRow></TableHead><TableBody>{matchingTeams.map(team => {
          const operation = operations.find(item => item.teamId === team.id && activeStatuses.has(item.status))
          return <TableRow key={team.id} hover><TableCell><Typography variant="body2" fontWeight={700}>#{team.id} · {team.teamName}</Typography><Typography variant="caption" color="text.secondary">{team.teamLeader || 'Leader not listed'}</Typography></TableCell>
            <TableCell>{team.specialty || 'General'}<Typography display="block" variant="caption" color="text.secondary">{team.members || 'Skills not listed'}</Typography></TableCell>
            <TableCell>{team.location || 'Location unavailable'}</TableCell><TableCell>{availabilityByTeam.get(String(team.id))?.availableMembers ?? team.memberCount ?? 0} available / {availabilityByTeam.get(String(team.id))?.totalMembers ?? team.memberCount ?? 0}</TableCell>
            <TableCell>{[team.vehicles, team.equipment].filter(Boolean).join(' · ') || 'Not listed'}</TableCell>
            <TableCell>{operation ? <Button size="small" onClick={() => handleOpen(operation)}>{operation.missionCode}</Button> : '—'}</TableCell>
            <TableCell><StatusChip status={team.status} /></TableCell><TableCell><Button size="small" onClick={() => setSelectedTeam(team)}>Details</Button></TableCell></TableRow>
        })}</TableBody></Table></TableContainer> : <EmptyState title="No teams found" message="Adjust the search or status filter." />}
      </Paper>
    </Stack>
  )

  const renderOperations = () => (
    <Stack spacing={2}>
      {!operationId && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
        <TextField size="small" fullWidth label="Search assigned operations" value={search} onChange={event => setSearch(event.target.value)} />
        <FormControl size="small" sx={{ minWidth: 200 }}><InputLabel>Status</InputLabel>
          <Select value={teamFilter} label="Status" onChange={event => setTeamFilter(event.target.value)}>
            <MenuItem value="ALL">All statuses</MenuItem>{[...new Set(operations.map(item => item.status))].map(status => <MenuItem key={status} value={status}>{status?.replaceAll('_', ' ')}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>}
      {operationId ? selectedOperation ? <Stack spacing={2}>
        <Button startIcon={<ArrowBackIcon />} sx={{ alignSelf: 'flex-start' }} onClick={() => navigate('/rescue-manager/operations')}>Back to operations</Button>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.6fr) minmax(300px, .8fr)' }, gap: 2 }}>
          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}><Box><Typography variant="h5" fontWeight={750}>{selectedOperation.missionCode}</Typography><Typography color="text.secondary">{selectedOperation.title}</Typography></Box><StatusChip status={selectedOperation.status} /></Stack>
              <Divider sx={{ my: 1.5 }} />
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                <Box><Typography variant="caption" color="text.secondary">Incident</Typography><Typography>{selectedOperation.disasterType || selectedOperation.disasterName}</Typography></Box>
                <Box><Typography variant="caption" color="text.secondary">Severity</Typography><Typography>{selectedOperation.disasterSeverity || selectedOperation.priority}</Typography></Box>
                <Box><Typography variant="caption" color="text.secondary">Location</Typography><Typography>{selectedOperation.disasterLocation || 'Unavailable'}</Typography></Box>
                <Box><Typography variant="caption" color="text.secondary">Coordinates</Typography><Typography>{selectedOperation.disasterLatitude}, {selectedOperation.disasterLongitude}</Typography></Box>
                <Box><Typography variant="caption" color="text.secondary">Assigned team</Typography><Typography>{teamDetail?.teamName || selectedOperation.teamName}</Typography></Box>
                <Box><Typography variant="caption" color="text.secondary">Destination</Typography><Typography>{destinationLabel(selectedOperation)}</Typography></Box>
              </Box>
              {incident?.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>{incident.description}</Typography>}
              {selectedOperation.instructions && <Alert severity="info" sx={{ mt: 1.5 }}>{selectedOperation.instructions}</Alert>}
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Operation Route Map</Typography>
              {routeMapLoading && <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Calculating road route…</Typography>}
              {routeMapError && <Alert severity="warning" sx={{ mb: 1 }}>{routeMapError}</Alert>}
              {!isAcknowledged ? (
                <Alert severity="info">Acknowledge this operation to display the route from the assigned rescue team to the incident location.</Alert>
              ) : isBeforeRescueStart ? (
                <Paper variant="outlined" sx={{ p: 1.25, borderRadius: 1 }}>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Rescue Team → Incident</Typography>
                  <MapView
                    key={`team-inc-${selectedOperation.id}`}
                    locations={mapLocations.filter(item => (item.entityType === 'RESCUE_TEAM' && String(item.entityId) === String(selectedOperation.teamId)) || (item.entityType === 'INCIDENT' && String(item.entityId) === String(selectedOperation.disasterId)))}
                    routes={teamIncidentPoints.length > 1 ? [{ key: `team-inc-${selectedOperation.id}`, points: teamIncidentPoints, color: '#15806d', weight: 5, selected: true }] : []}
                    fitToRoutes
                    height="340px"
                  />
                  {teamIncidentPlan?.distanceKm != null && <Typography variant="caption" color="text.secondary">{Number(teamIncidentPlan.distanceKm).toFixed(1)} km · {Math.round(teamIncidentPlan.etaMinutes || 0)} min</Typography>}
                </Paper>
              ) : (
                <Paper variant="outlined" sx={{ p: 1.25, borderRadius: 1 }}>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                    Incident → {activeFacility ? activeFacility.name : 'Selected Destination'}
                  </Typography>
                  {!activeFacility && <Alert severity="info" sx={{ mb: 1 }}>Select a hospital or shelter destination to display the route from the incident to the destination.</Alert>}
                  <MapView
                    key={`inc-dest-${selectedOperation.id}-${activeFacility?.id || 'none'}`}
                    locations={mapLocations.filter(item => (item.entityType === 'INCIDENT' && String(item.entityId) === String(selectedOperation.disasterId)) || (activeFacility && item.entityType === activeFacilityType && String(item.entityId) === String(activeFacility.id)))}
                    routes={incidentFacilityPoints.length > 1 ? [{ key: `inc-dest-${selectedOperation.id}-${activeFacility?.id || 'none'}`, points: incidentFacilityPoints, color: '#dc7a3d', weight: 5, selected: true }] : []}
                    fitToRoutes
                    height="340px"
                  />
                  {incidentFacilityPlan?.distanceKm != null && <Typography variant="caption" color="text.secondary">{Number(incidentFacilityPlan.distanceKm).toFixed(1)} km · {Math.round(incidentFacilityPlan.etaMinutes || 0)} min</Typography>}
                </Paper>
              )}
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Activity Timeline</Typography>
              {operationEvents.length ? operationEvents.map(event => (
                <Stack key={event.id} direction="row" spacing={1.5} sx={{ py: .8, borderTop: '1px solid', borderColor: 'divider' }}><Typography variant="caption" color="text.secondary" sx={{ minWidth: 150 }}>{timeText(event.occurredAt)}</Typography><Typography variant="body2">{event.message}</Typography></Stack>
              )) : <Typography variant="body2" color="text.secondary">No activity recorded yet.</Typography>}
            </Paper>
          </Stack>
          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>Operation Actions</Typography>
              <Stack spacing={1}>
                {!selectedOperation.acknowledgedAt && <Button variant="contained" onClick={() => acknowledge(selectedOperation)} disabled={busyId === selectedOperation.id}>Acknowledge Assignment</Button>}
                {selectedOperation.acknowledgedAt && ['PENDING', 'ASSIGNED'].includes(selectedOperation.status) && <Button variant="contained" onClick={() => updateOperation(selectedOperation, () => missionApi.startRescue(selectedOperation.id))}>Started Rescue</Button>}
                {selectedOperation.status === 'IN_PROGRESS' && <>
                  <FormControl size="small"><InputLabel>Destination type</InputLabel><Select label="Destination type" value={destinationType} onChange={event => { setDestinationType(event.target.value); setDestinationId(''); setRouteData(null) }}><MenuItem value="HOSPITAL">Hospital</MenuItem><MenuItem value="SHELTER">Shelter</MenuItem></Select></FormControl>
                  <FormControl size="small"><InputLabel>Select destination</InputLabel><Select label="Select destination" value={destinationId} onChange={event => { setDestinationId(event.target.value); setRouteData(null) }}><MenuItem value="">Choose a facility</MenuItem>{facilityRows.map(facility => <MenuItem key={facility.id} value={String(facility.id)}>{facility.name} · {facility.address || facility.location || 'Address unavailable'}</MenuItem>)}</Select></FormControl>
                  <Button variant="outlined" startIcon={<RouteIcon />} onClick={calculateRoute} disabled={routeBusy || !destinationId}>{routeBusy ? 'Calculating…' : 'Calculate route'}</Button>
                  {routeData && <Alert severity="success">{routeData.distanceKm.toFixed(1)} km · {Math.round(routeData.etaMinutes)} min · {routeData.legs.some(leg => leg.fallback) ? 'Includes straight-line fallback estimate' : 'Road route'}</Alert>}
                  {routeData && <Button variant="contained" onClick={saveDestination}>Save destination and route</Button>}
                </>}
                {selectedOperation.status === 'IN_PROGRESS' && selectedOperation.destinationId && <Button variant="contained" onClick={() => updateOperation(selectedOperation, () => missionApi.markEnRoute(selectedOperation.id))}>En Route to Destination</Button>}
                {(selectedOperation.status === 'EN_ROUTE_TO_DESTINATION' || (selectedOperation.status === 'IN_PROGRESS' && selectedOperation.destinationId)) && <Button variant="contained" color="success" onClick={() => setArrivalDialog(true)}>Report Arrival</Button>}
                {selectedOperation.status === 'ARRIVAL_REPORTED' && <Alert severity="info">Arrival reported {timeText(selectedOperation.arrivalReportedAt)}. Awaiting destination confirmation.</Alert>}
                {selectedOperation.status === 'ARRIVAL_CONFIRMED' && <Button variant="contained" color="success" onClick={() => updateOperation(selectedOperation, () => missionApi.completeOperation(selectedOperation.id))}>Mark Operation Completed</Button>}
                {selectedOperation.status === 'COMPLETED' && <Alert severity="success">Operation resolved and incident marked as resolved.</Alert>}
                <Typography variant="caption" color="text.secondary">Assignment acknowledgement and facility arrival confirmation are recorded independently.</Typography>
              </Stack>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
              <Typography variant="subtitle1" fontWeight={700}>Assigned Team</Typography>
              <Typography variant="body2">{teamDetail?.teamName || selectedOperation.teamName}</Typography>
              <Typography variant="caption" color="text.secondary">{teamDetail?.specialty || 'Capabilities unavailable'} · {teamDetail?.memberCount ?? '—'} members</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>Vehicles: {teamDetail?.vehicles || 'Not listed'}</Typography>
              <Typography variant="body2">Equipment: {teamDetail?.equipment || 'Not listed'}</Typography>
            </Paper>
          </Stack>
        </Box>
      </Stack> : <Box sx={{ display: 'grid', placeItems: 'center', minHeight: 240 }}><CircularProgress /></Box>
        : <Paper variant="outlined" sx={{ borderRadius: 1 }}><OperationsTable operations={matchingOperations} onOpen={handleOpen} onAcknowledge={acknowledge} busyId={busyId} /></Paper>}
    </Stack>
  )

  const renderHistory = () => <Stack spacing={2}>
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
      <TextField size="small" fullWidth label="Search completed operations" value={search} onChange={event => setSearch(event.target.value)} />
      <FormControl size="small" sx={{ minWidth: 190 }}><InputLabel>Destination</InputLabel><Select value={historyDestinationFilter} label="Destination" onChange={event => setHistoryDestinationFilter(event.target.value)}><MenuItem value="ALL">All destinations</MenuItem><MenuItem value="HOSPITAL">Hospital</MenuItem><MenuItem value="SHELTER">Shelter</MenuItem></Select></FormControl>
    </Stack>
    <Paper variant="outlined" sx={{ borderRadius: 1 }}>{historyRows.length ? <TableContainer><Table size="small"><TableHead><TableRow><TableCell>Operation</TableCell><TableCell>Incident</TableCell><TableCell>Team</TableCell><TableCell>Destination</TableCell><TableCell>Completed</TableCell><TableCell>Duration</TableCell><TableCell>Status</TableCell><TableCell /></TableRow></TableHead><TableBody>{historyRows.map(operation => {
      const start = operation.rescueStartedAt || operation.startTime
      const duration = start && operation.completedAt ? Math.max(0, Math.round((new Date(operation.completedAt) - new Date(start)) / 60000)) : null
      return <TableRow key={operation.id} hover><TableCell>{operation.missionCode}</TableCell><TableCell>{operation.disasterName}<Typography display="block" variant="caption" color="text.secondary">{operation.disasterLocation}</Typography></TableCell><TableCell>{operation.teamName}</TableCell><TableCell>{destinationLabel(operation)}</TableCell><TableCell>{timeText(operation.completedAt)}</TableCell><TableCell>{duration == null ? '—' : `${Math.floor(duration / 60)}h ${duration % 60}m`}</TableCell><TableCell><StatusChip status={operation.status} /></TableCell><TableCell><Button size="small" onClick={() => handleOpen(operation)}>Details</Button></TableCell></TableRow>
    })}</TableBody></Table></TableContainer> : <EmptyState title="No completed operations" message="Completed operations will be archived here." />}</Paper>
  </Stack>

  const renderNotifications = () => <Stack spacing={1.25}>
    <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography color="text.secondary">Assignments, updates, resource decisions, and arrival confirmations</Typography><Button size="small" startIcon={<RefreshIcon />} onClick={refresh}>Refresh</Button></Stack>
    {notifications.length ? notifications.map(notification => <Paper key={notification.id} variant="outlined" sx={{ p: 1.75, borderLeft: '3px solid', borderLeftColor: notification.read ? 'divider' : 'primary.main', borderRadius: 1 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}><Box><Typography fontWeight={700}>{notification.title}</Typography><Typography variant="body2" color="text.secondary">{notification.message}</Typography><Typography variant="caption" color="text.secondary">{timeText(notification.createdAt)}</Typography></Box>{!notification.read && <Button size="small" onClick={() => markRead(notification)}>Mark read</Button>}</Stack>
    </Paper>) : <EmptyState title="No notifications" message="You are up to date." />}
  </Stack>

  const renderContent = () => {
    if (loading) return <Box sx={{ minHeight: 300, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>
    if (pageError) return <Alert severity="warning" action={<Button color="inherit" size="small" onClick={refresh}>Retry</Button>}>{pageError}</Alert>
    if (section === 'dashboard') return renderDashboard()
    if (section === 'teams') return renderTeams()
    if (section === 'operations') return renderOperations()
    if (section === 'history') return renderHistory()
    if (section === 'notifications') return renderNotifications()
      if (section === 'settings') return <ManagerSettings />
    if (section === 'resources') return <ResourceRequests operations={operations} onRefresh={refresh} />
    return <EmptyState title="Page not found" message="Choose a section from the Rescue Manager navigation." />
  }

  return (
    <Box sx={{ minHeight: '100vh', display: { md: 'flex' }, bgcolor: 'background.default' }}>
      <Box component="aside" sx={{ width: { xs: '100%', md: 252 }, flex: '0 0 auto', p: 2, color: '#f4f8f6', bgcolor: '#14332f', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1, py: .75 }}><Box sx={{ width: 36, height: 36, display: 'grid', placeItems: 'center', borderRadius: 1, bgcolor: '#d95843', fontWeight: 800, fontSize: 20 }}>R</Box><Box><Typography fontWeight={800} lineHeight={1.1}>ResQ AI</Typography><Typography variant="caption" sx={{ color: '#abc1bb' }}>Rescue operations</Typography></Box></Box>
        <Divider sx={{ borderColor: 'rgba(255,255,255,.14)' }} />
        <Box component="nav" aria-label="Rescue Manager navigation" sx={{ display: { xs: 'flex', md: 'grid' }, gap: .5, overflowX: 'auto' }}>
          {navItems.map(item => {
            const Icon = item.icon
            const active = section === item.key && !operationId
            return <Button key={item.key} onClick={() => { setSearch(''); setTeamFilter('ALL'); navigate(`/rescue-manager/${item.key === 'dashboard' ? '' : item.key}`) }} startIcon={<Icon />} sx={{ justifyContent: 'flex-start', color: active ? '#fff' : '#bfd0cc', bgcolor: active ? 'rgba(255,255,255,.12)' : 'transparent', whiteSpace: 'nowrap', px: 1.25, '&:hover': { bgcolor: 'rgba(255,255,255,.1)' } }}>{item.label}</Button>
          })}
        </Box>
        <Box sx={{ mt: { md: 'auto' }, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, p: 1, border: '1px solid rgba(255,255,255,.15)', borderRadius: 1 }}>
          <Box sx={{ minWidth: 0 }}><Typography variant="body2" fontWeight={700} noWrap>{user?.username || 'Rescue Manager'}</Typography><Typography variant="caption" sx={{ color: '#abc1bb' }}>Rescue Manager</Typography></Box>
          <Button size="small" aria-label="Log out" title="Log out" onClick={logout} sx={{ minWidth: 36, color: '#f4f8f6' }}><LogoutIcon fontSize="small" /></Button>
        </Box>
      </Box>
      <Box component="main" sx={{ minWidth: 0, flex: 1, px: { xs: 1.5, md: 3 }, py: { xs: 1.5, md: 2.5 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ mb: 2.5 }}>
          <Box><Typography variant="h4" fontWeight={800}>{pageTitle}</Typography><Typography color="text.secondary">Admin-assigned response operations · live database</Typography></Box>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={refresh}>Refresh</Button>
        </Stack>
        {renderContent()}
      </Box>
      <Dialog open={Boolean(selectedTeam)} onClose={() => setSelectedTeam(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Team #{selectedTeam?.id} · {selectedTeam?.teamName}</DialogTitle>
        <DialogContent dividers><Stack spacing={1}><Typography><b>Type:</b> {selectedTeam?.specialty || 'Not listed'}</Typography><Typography><b>Location:</b> {selectedTeam?.location || 'Not listed'} ({selectedTeam?.latitude}, {selectedTeam?.longitude})</Typography><Typography><b>Team size:</b> {selectedTeam?.memberCount || 0} / {selectedTeam?.maxCapacity || selectedTeam?.memberCount || 0}</Typography><Typography><b>Members / skills:</b> {selectedTeam?.members || 'Not listed'}</Typography><Typography><b>Vehicles:</b> {selectedTeam?.vehicles || 'Not listed'}</Typography><Typography><b>Equipment:</b> {selectedTeam?.equipment || 'Not listed'}</Typography><Typography><b>Current operation:</b> {operations.find(item => item.teamId === selectedTeam?.id && activeStatuses.has(item.status))?.missionCode || 'None'}</Typography><StatusChip status={selectedTeam?.status} /></Stack></DialogContent>
        <DialogActions><Button onClick={() => setSelectedTeam(null)}>Close</Button></DialogActions>
      </Dialog>
      <Dialog open={arrivalDialog} onClose={() => setArrivalDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Report destination arrival</DialogTitle>
        <DialogContent><Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Enter the actual arrival time. The destination facility must confirm before this operation can be completed.</Typography><TextField fullWidth type="datetime-local" label="Actual arrival time" InputLabelProps={{ shrink: true }} value={arrivedAt} onChange={event => setArrivedAt(event.target.value)} /></DialogContent>
        <DialogActions><Button onClick={() => setArrivalDialog(false)}>Cancel</Button><Button variant="contained" onClick={reportArrival} disabled={!arrivedAt}>Report Arrival</Button></DialogActions>
      </Dialog>
    </Box>
  )
}

function ResourceRequests({ operations, onRefresh }) {
  const [requests, setRequests] = useState([])
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ missionId: '', resourceId: '', quantity: 1, priority: 'MEDIUM', deliveryLocation: '', description: '' })
  const [selectedRequest, setSelectedRequest] = useState(null)

  const loadRequests = async () => {
    setLoading(true)
    try {
      const [requestsResponse, catalogResponse] = await Promise.all([resourceRequestApi.getAll(), warehouseApi.getCatalog()])
      setRequests(rows(requestsResponse))
      setCatalog(rows(catalogResponse))
    } catch { toast.error('Resource request data could not be loaded') }
    finally { setLoading(false) }
  }
  useEffect(() => { loadRequests() }, [])

  const submitRequest = async () => {
    try {
      await resourceRequestApi.create({ ...form, missionId: Number(form.missionId), resourceId: Number(form.resourceId), quantity: Number(form.quantity) })
      toast.success('Resource request submitted to warehouse management')
      setDialogOpen(false)
      setForm({ missionId: '', resourceId: '', quantity: 1, priority: 'MEDIUM', deliveryLocation: '', description: '' })
      await loadRequests()
    } catch (error) { toast.error(error.response?.data?.message || 'Resource request could not be submitted') }
  }

  const handleConfirmDelivery = async (reqId) => {
    try {
      await resourceRequestApi.confirmDelivery(reqId)
      toast.success('Delivery confirmed successfully')
      setSelectedRequest(null)
      await loadRequests()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not confirm delivery')
    }
  }

  return <Stack spacing={2}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}><Typography color="text.secondary">Requests are routed to warehouse management; this page never changes warehouse stock.</Typography><Button variant="contained" startIcon={<InventoryIcon />} onClick={() => setDialogOpen(true)}>New resource request</Button></Stack>
    <Paper variant="outlined" sx={{ borderRadius: 1 }}>
      {loading ? <Box sx={{ p: 4, display: 'grid', placeItems: 'center' }}><CircularProgress size={26} /></Box> : requests.length ? <TableContainer><Table size="small"><TableHead><TableRow><TableCell>Request</TableCell><TableCell>Operation</TableCell><TableCell>Resource</TableCell><TableCell>Quantity</TableCell><TableCell>Priority</TableCell><TableCell>Warehouse</TableCell><TableCell>Delivery location</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>{requests.map(request => <TableRow key={request.id} hover><TableCell>RR-{request.id}</TableCell><TableCell>{request.missionCode}</TableCell><TableCell>{request.resourceName}</TableCell><TableCell>{request.quantity} {request.unit}</TableCell><TableCell>{request.priority}</TableCell><TableCell>{request.warehouseName || 'Unassigned'}</TableCell><TableCell>{request.deliveryLocation}</TableCell><TableCell><StatusChip status={request.status} /></TableCell><TableCell align="right"><Stack direction="row" spacing={1} justifyContent="flex-end">{request.status === 'DISPATCHED' && <Button size="small" variant="contained" color="success" onClick={() => handleConfirmDelivery(request.id)}>Confirm Delivery</Button>}<Button size="small" onClick={() => setSelectedRequest(request)}>Details</Button></Stack></TableCell></TableRow>)}</TableBody></Table></TableContainer> : <EmptyState title="No resource requests" message="Create a request linked to an active rescue operation." />}
    </Paper>
    <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
      <DialogTitle>Request additional resources</DialogTitle><DialogContent><Stack spacing={1.5} sx={{ pt: 1 }}>
        <FormControl size="small" fullWidth><InputLabel>Linked operation</InputLabel><Select label="Linked operation" value={form.missionId} onChange={event => setForm(current => ({ ...current, missionId: event.target.value }))}><MenuItem value="">Select operation</MenuItem>{operations.filter(operation => activeStatuses.has(operation.status)).map(operation => <MenuItem key={operation.id} value={operation.id}>{operation.missionCode} · {operation.disasterName}</MenuItem>)}</Select></FormControl>
        <FormControl size="small" fullWidth><InputLabel>Resource name</InputLabel><Select label="Resource name" value={form.resourceId} onChange={event => setForm(current => ({ ...current, resourceId: event.target.value }))}><MenuItem value="">Select catalog item</MenuItem>{catalog.map(item => <MenuItem key={item.id} value={item.id}>{item.name} · {item.category}</MenuItem>)}</Select></FormControl>
        <TextField size="small" type="number" label="Required quantity" inputProps={{ min: 1 }} value={form.quantity} onChange={event => setForm(current => ({ ...current, quantity: event.target.value }))} />
        <FormControl size="small"><InputLabel>Priority</InputLabel><Select label="Priority" value={form.priority} onChange={event => setForm(current => ({ ...current, priority: event.target.value }))}><MenuItem value="LOW">Low</MenuItem><MenuItem value="MEDIUM">Medium</MenuItem><MenuItem value="HIGH">High</MenuItem><MenuItem value="CRITICAL">Critical</MenuItem></Select></FormControl>
        <TextField size="small" label="Delivery location" value={form.deliveryLocation} onChange={event => setForm(current => ({ ...current, deliveryLocation: event.target.value }))} />
        <TextField size="small" multiline minRows={2} label="Request description" value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} />
      </Stack></DialogContent><DialogActions><Button onClick={() => setDialogOpen(false)}>Cancel</Button><Button variant="contained" onClick={submitRequest} disabled={!form.missionId || !form.resourceId || Number(form.quantity) < 1 || !form.deliveryLocation.trim()}>Submit request</Button></DialogActions>
    </Dialog>
    <Dialog open={Boolean(selectedRequest)} onClose={() => setSelectedRequest(null)} maxWidth="sm" fullWidth><DialogTitle>Resource request RR-{selectedRequest?.id}</DialogTitle><DialogContent dividers><Stack spacing={.75}><Typography><b>Resource:</b> {selectedRequest?.resourceName} ({selectedRequest?.resourceCategory})</Typography><Typography><b>Operation:</b> {selectedRequest?.missionCode}</Typography><Typography><b>Quantity Requested:</b> {selectedRequest?.quantity} {selectedRequest?.unit}</Typography>{selectedRequest?.approvedQuantity && <Typography><b>Quantity Approved:</b> {selectedRequest?.approvedQuantity} {selectedRequest?.unit}</Typography>}<Typography><b>Priority:</b> {selectedRequest?.priority}</Typography><Typography><b>Delivery Location:</b> {selectedRequest?.deliveryLocation}</Typography><Typography><b>Status:</b> {selectedRequest?.status}</Typography><Typography><b>Warehouse:</b> {selectedRequest?.warehouseName || 'Pending assignment'}</Typography>{selectedRequest?.trackingNumber && <Typography><b>Tracking #:</b> {selectedRequest?.trackingNumber}</Typography>}{selectedRequest?.dispatchNotes && <Typography><b>Dispatch Notes:</b> {selectedRequest?.dispatchNotes}</Typography>}<Typography><b>Request notes:</b> {selectedRequest?.description || '—'}</Typography><Typography><b>Decision:</b> {selectedRequest?.decisionNote || '—'}</Typography><Typography><b>Updated:</b> {timeText(selectedRequest?.updatedAt)}</Typography></Stack></DialogContent><DialogActions><Button onClick={() => setSelectedRequest(null)}>Close</Button>{selectedRequest?.status === 'DISPATCHED' && <Button variant="contained" color="success" onClick={() => handleConfirmDelivery(selectedRequest.id)}>Confirm Delivery</Button>}</DialogActions></Dialog>
  </Stack>
}

function ManagerSettings() {
  const [form, setForm] = useState({ email: '', phone: '', address: '', emergencyContact: '' })
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    userApi.getProfile().then(response => setForm({
      email: response.data.email || '',
      phone: response.data.phone || '',
      address: response.data.address || '',
      emergencyContact: response.data.emergencyContact || ''
    })).catch(() => toast.error('Profile settings could not be loaded')).finally(() => setLoading(false))
  }, [])

  const saveProfile = async () => {
    setSaving(true)
    try {
      await userApi.updateProfile(form)
      toast.success('Profile settings saved')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Profile settings could not be saved')
    } finally { setSaving(false) }
  }

  const changePassword = async () => {
    if (!password.currentPassword || !password.newPassword || !password.confirmPassword) {
      toast.error('Complete all password fields')
      return
    }
    if (password.newPassword.length < 6 || password.newPassword !== password.confirmPassword) {
      toast.error('Use at least six characters and make sure the new passwords match')
      return
    }
    try {
      await userApi.changePassword({ currentPassword: password.currentPassword, newPassword: password.newPassword })
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' })
      toast.success('Password changed')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Password could not be changed')
    }
  }

  if (loading) return <Box sx={{ minHeight: 220, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>

  return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 2 }}>
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 1 }}>
      <Typography variant="h6" fontWeight={700}>Profile</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Update the contact details associated with your account.</Typography>
      <Stack spacing={1.5}>
        <TextField size="small" label="Email" type="email" value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} />
        <TextField size="small" label="Phone" value={form.phone} onChange={event => setForm(current => ({ ...current, phone: event.target.value }))} />
        <TextField size="small" label="Address" value={form.address} onChange={event => setForm(current => ({ ...current, address: event.target.value }))} />
        <TextField size="small" label="Emergency contact" value={form.emergencyContact} onChange={event => setForm(current => ({ ...current, emergencyContact: event.target.value }))} />
        <Button variant="contained" onClick={saveProfile} disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</Button>
      </Stack>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 1 }}>
      <Typography variant="h6" fontWeight={700}>Security</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Change your account password.</Typography>
      <Stack spacing={1.5}>
        <TextField size="small" type="password" label="Current password" value={password.currentPassword} onChange={event => setPassword(current => ({ ...current, currentPassword: event.target.value }))} />
        <TextField size="small" type="password" label="New password" value={password.newPassword} onChange={event => setPassword(current => ({ ...current, newPassword: event.target.value }))} />
        <TextField size="small" type="password" label="Confirm new password" value={password.confirmPassword} onChange={event => setPassword(current => ({ ...current, confirmPassword: event.target.value }))} />
        <Button variant="outlined" onClick={changePassword}>Update password</Button>
      </Stack>
    </Paper>
  </Box>
}
