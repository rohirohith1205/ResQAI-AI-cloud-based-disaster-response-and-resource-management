import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControl, FormControlLabel, InputLabel, LinearProgress, MenuItem,
  Paper, Select, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography
} from '@mui/material'
import DashboardIcon from '@mui/icons-material/Dashboard'
import LocalHospitalIcon from '@mui/icons-material/LocalHospital'
import AmbulanceIcon from '@mui/icons-material/DirectionsCar'
import FactCheckIcon from '@mui/icons-material/FactCheck'
import AssignmentIcon from '@mui/icons-material/Assignment'
import NotificationsIcon from '@mui/icons-material/Notifications'
import AssessmentIcon from '@mui/icons-material/Assessment'
import RefreshIcon from '@mui/icons-material/Refresh'
import LogoutIcon from '@mui/icons-material/Logout'
import EditIcon from '@mui/icons-material/Edit'
import AddIcon from '@mui/icons-material/Add'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import SearchIcon from '@mui/icons-material/Search'

import { useAuth } from '../context/AuthContext'
import EmptyState from '../components/EmptyState'
import {
  hospitalApi, hospitalOperationsApi, missionApi,
  resourceRequestApi, warehouseApi, notificationApi
} from '../services/api'
import toast from 'react-hot-toast'

const navItems = [
  { key: 'dashboard', label: 'Overview', icon: DashboardIcon },
  { key: 'hospitals', label: 'Hospital Management', icon: LocalHospitalIcon },
  { key: 'incoming', label: 'Incoming Cases', icon: AmbulanceIcon },
  { key: 'arrivals', label: 'Patient Arrivals', icon: FactCheckIcon },
  { key: 'requests', label: 'Resource Requests', icon: AssignmentIcon },
  { key: 'notifications', label: 'Notifications', icon: NotificationsIcon },
  { key: 'reports', label: 'Reports', icon: AssessmentIcon },
]

const rows = res => Array.isArray(res?.data) ? res.data : Array.isArray(res?.data?.content) ? res.data.content : []
const timeText = v => v ? new Date(v).toLocaleString() : '—'

function Metric({ label, value, accent, subtext }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, minHeight: 96, borderTop: '3px solid', borderTopColor: accent, borderRadius: 1.5 }}>
      <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase" letterSpacing={0.5}>
        {label}
      </Typography>
      <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5, color: 'text.primary' }}>
        {value}
      </Typography>
      {subtext && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, display: 'block' }}>
          {subtext}
        </Typography>
      )}
    </Paper>
  )
}

function StatusChip({ status }) {
  const s = (status || 'UNKNOWN').toUpperCase()
  let color = 'default'
  if (['READY', 'DELIVERED', 'ARRIVAL_CONFIRMED', 'COMPLETED'].includes(s)) color = 'success'
  else if (['APPROVED', 'DISPATCHED', 'EN_ROUTE_TO_DESTINATION', 'IN_PROGRESS', 'BUSY'].includes(s)) color = 'info'
  else if (['PENDING', 'ARRIVAL_REPORTED', 'NEAR_CAPACITY', 'ASSIGNED'].includes(s)) color = 'warning'
  else if (['REJECTED', 'FULL'].includes(s)) color = 'error'
  return <Chip size="small" label={s.replaceAll('_', ' ')} color={color} sx={{ fontWeight: 600, fontSize: '0.73rem' }} />
}

export default function HospitalManagerDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const section = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean)
    return parts[1] || 'dashboard'
  }, [location.pathname])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [opsData, setOpsData] = useState(null)
  const [hospitals, setHospitals] = useState([])
  const [incomingMissions, setIncomingMissions] = useState([])
  const [awaitingArrivals, setAwaitingArrivals] = useState([])
  const [requests, setRequests] = useState([])
  const [catalog, setCatalog] = useState([])
  const [notifications, setNotifications] = useState([])

  // Hospital search & edit
  const [search, setSearch] = useState('')
  const [editHospital, setEditHospital] = useState(null)
  const [hospForm, setHospForm] = useState({
    name: '', availableBeds: 0, icuBeds: 0, doctorsAvailable: 0,
    ambulanceAvailable: true, bloodBank: true, contact: '', address: ''
  })
  const [savingHosp, setSavingHosp] = useState(false)

  // Arrival confirmation dialog
  const [confirmMission, setConfirmMission] = useState(null)
  const [patientCount, setPatientCount] = useState('1')
  const [confirming, setConfirming] = useState(false)

  // Resource request dialog
  const [reqOpen, setReqOpen] = useState(false)
  const [reqForm, setReqForm] = useState({
    resourceId: '', quantity: 10, priority: 'HIGH', hospitalId: '', description: ''
  })
  const [submittingReq, setSubmittingReq] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [opsRes, hospRes, incRes, arrRes, reqRes, catRes, notifRes] = await Promise.allSettled([
        hospitalOperationsApi.getDashboard(),
        hospitalApi.getAll(),
        missionApi.getIncomingHospitalMissions(),
        missionApi.getHospitalArrivalConfirmations(),
        resourceRequestApi.getAll(),
        warehouseApi.getCatalog(),
        notificationApi.getAll()
      ])
      if (opsRes.status === 'fulfilled') setOpsData(opsRes.value.data)
      if (hospRes.status === 'fulfilled') setHospitals(rows(hospRes.value))
      if (incRes.status === 'fulfilled') setIncomingMissions(rows(incRes.value))
      if (arrRes.status === 'fulfilled') setAwaitingArrivals(rows(arrRes.value))
      if (reqRes.status === 'fulfilled') setRequests(rows(reqRes.value))
      if (catRes.status === 'fulfilled') setCatalog(rows(catRes.value))
      if (notifRes.status === 'fulfilled') setNotifications(rows(notifRes.value))
    } catch {
      setError('Unable to load hospital manager data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const summary = useMemo(() => {
    const opsHospitals = opsData?.hospitals || []
    const totalHospitals = hospitals.length
    const availableBeds = hospitals.reduce((s, h) => s + (h.availableBeds || 0), 0)
    const icuBeds = hospitals.reduce((s, h) => s + (h.icuBeds || 0), 0)
    const totalBeds = opsHospitals.length > 0
      ? opsHospitals.reduce((s, h) => s + (h.totalBeds || 0), 0)
      : availableBeds + icuBeds
    const occupiedBeds = opsHospitals.length > 0
      ? opsHospitals.reduce((s, h) => s + (h.occupiedBeds || 0), 0)
      : Math.max(0, totalBeds - availableBeds)
    const totalIcu = opsHospitals.reduce((s, h) => s + (h.totalIcuBeds || 0), 0)
    return { totalHospitals, totalBeds, availableBeds, occupiedBeds, icuBeds, totalIcu }
  }, [hospitals, opsData])

  const filteredHospitals = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return hospitals
    return hospitals.filter(h =>
      (h.name || '').toLowerCase().includes(q) ||
      (h.address || '').toLowerCase().includes(q)
    )
  }, [hospitals, search])

  const openEditHospital = (h) => {
    setEditHospital(h)
    setHospForm({
      name: h.name || '',
      availableBeds: h.availableBeds ?? 0,
      icuBeds: h.icuBeds ?? 0,
      doctorsAvailable: h.doctorsAvailable ?? 0,
      ambulanceAvailable: !!h.ambulanceAvailable,
      bloodBank: !!h.bloodBank,
      contact: h.contact || '',
      address: h.address || ''
    })
  }

  const handleSaveHospital = async () => {
    if (!editHospital) return
    setSavingHosp(true)
    try {
      await hospitalApi.update(editHospital.id, {
        ...editHospital,
        ...hospForm,
        availableBeds: Number(hospForm.availableBeds),
        icuBeds: Number(hospForm.icuBeds),
        doctorsAvailable: Number(hospForm.doctorsAvailable)
      })
      toast.success(`Updated ${hospForm.name}`)
      setEditHospital(null)
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to update hospital')
    } finally {
      setSavingHosp(false)
    }
  }

  const handleConfirmArrival = async () => {
    if (!confirmMission?.destinationHospitalId) return
    setConfirming(true)
    try {
      const countNum = parseInt(patientCount, 10)
      await missionApi.confirmHospitalArrival(
        confirmMission.id,
        confirmMission.destinationHospitalId,
        Number.isFinite(countNum) && countNum > 0 ? countNum : null
      )
      toast.success(`Confirmed patient arrival for ${confirmMission.missionCode}`)
      setConfirmMission(null)
      setPatientCount('1')
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to confirm arrival')
    } finally {
      setConfirming(false)
    }
  }

  const handleCreateRequest = async () => {
    if (!reqForm.resourceId || !reqForm.hospitalId || Number(reqForm.quantity) <= 0) {
      toast.error('Select a supply item, target hospital, and valid quantity')
      return
    }
    const target = hospitals.find(h => String(h.id) === String(reqForm.hospitalId))
    const deliveryLocation = target ? `${target.name}${target.address ? ` - ${target.address}` : ''}` : 'Hospital Facility'
    setSubmittingReq(true)
    try {
      await resourceRequestApi.create({
        resourceId: Number(reqForm.resourceId),
        quantity: Number(reqForm.quantity),
        priority: reqForm.priority,
        deliveryLocation,
        description: reqForm.description
      })
      toast.success('Medical supply request submitted to Warehouse Manager')
      setReqOpen(false)
      setReqForm({ resourceId: '', quantity: 10, priority: 'HIGH', hospitalId: '', description: '' })
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to submit resource request')
    } finally {
      setSubmittingReq(false)
    }
  }

  const handleConfirmDelivery = async (reqId) => {
    try {
      await resourceRequestApi.confirmDelivery(reqId)
      toast.success('Supply delivery confirmed')
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to confirm delivery')
    }
  }

  const handleMarkRead = async (id) => {
    try {
      await notificationApi.markAsRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    } catch { /* ignore */ }
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead()
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      toast.success('All notifications marked as read')
    } catch { /* ignore */ }
  }

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Sidebar */}
      <Box sx={{
        width: 248, flexShrink: 0, bgcolor: '#0d1e36', color: '#e2e8f0',
        display: 'flex', flexDirection: 'column', borderRight: '1px solid #1e3354'
      }}>
        <Box sx={{ p: 2.25, borderBottom: '1px solid #1e3354' }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box sx={{
              width: 34, height: 34, borderRadius: 1.5, bgcolor: '#e53e3e',
              display: 'grid', placeItems: 'center', fontWeight: 900, color: '#fff'
            }}>R</Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={800} lineHeight={1.1} color="#fff">
                ResQ <Box component="span" sx={{ color: '#63b3ed' }}>AI</Box>
              </Typography>
              <Typography variant="caption" color="#94a3b8">Hospital Manager</Typography>
            </Box>
          </Stack>
        </Box>

        <Box sx={{ flex: 1, p: 1.25 }}>
          <Typography variant="overline" sx={{ px: 1.25, color: '#64748b', fontWeight: 700, fontSize: '0.68rem' }}>
            HOSPITAL OPERATIONS
          </Typography>
          <Stack spacing={0.5} sx={{ mt: 0.75 }}>
            {navItems.map(item => {
              const Icon = item.icon
              const active = section === item.key
              const path = item.key === 'dashboard' ? '/hospital-manager' : `/hospital-manager/${item.key}`
              return (
                <Button
                  key={item.key}
                  onClick={() => navigate(path)}
                  startIcon={<Icon fontSize="small" />}
                  fullWidth
                  sx={{
                    justifyContent: 'flex-start',
                    px: 1.5, py: 1, borderRadius: 1.5, textTransform: 'none', fontWeight: active ? 700 : 500,
                    color: active ? '#fff' : '#cbd5e1',
                    bgcolor: active ? 'rgba(59, 130, 246, 0.25)' : 'transparent',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' }
                  }}
                >
                  <Box sx={{ flex: 1, textAlign: 'left' }}>{item.label}</Box>
                  {item.key === 'arrivals' && awaitingArrivals.length > 0 && (
                    <Chip size="small" label={awaitingArrivals.length} color="warning" sx={{ height: 20, fontSize: '0.7rem' }} />
                  )}
                  {item.key === 'notifications' && unreadCount > 0 && (
                    <Chip size="small" label={unreadCount} color="error" sx={{ height: 20, fontSize: '0.7rem' }} />
                  )}
                </Button>
              )
            })}
          </Stack>
        </Box>

        <Box sx={{ p: 1.5, borderTop: '1px solid #1e3354' }}>
          <Typography variant="caption" color="#94a3b8" display="block" noWrap>
            Signed in as <b>{user?.username}</b>
          </Typography>
          <Button
            size="small" color="error" variant="outlined" fullWidth startIcon={<LogoutIcon />}
            onClick={() => { logout(); navigate('/login') }}
            sx={{ mt: 1, textTransform: 'none' }}
          >
            Logout
          </Button>
        </Box>
      </Box>

      {/* Main content */}
      <Box sx={{ flex: 1, p: 3, overflowX: 'hidden' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
          <Box>
            <Typography variant="h5" fontWeight={800}>
              {navItems.find(n => n.key === section)?.label || 'Hospital Manager'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Centralized hospital capacity, incoming patient arrivals, and medical supply coordination
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" startIcon={<RefreshIcon />} onClick={refresh} disabled={loading}>
              Refresh
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setReqOpen(true)}>
              Request Supplies
            </Button>
          </Stack>
        </Stack>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {loading && !hospitals.length ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* OVERVIEW */}
            {section === 'dashboard' && (
              <Stack spacing={3}>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 2 }}>
                  <Metric label="Total Hospitals" value={summary.totalHospitals} accent="#2563eb" subtext="Active medical facilities" />
                  <Metric label="Total Beds" value={summary.totalBeds} accent="#0284c7" subtext="Combined bed capacity" />
                  <Metric label="Available Beds" value={summary.availableBeds} accent="#16a34a" subtext="Ready for admissions" />
                  <Metric label="Occupied Beds" value={summary.occupiedBeds} accent="#ea580c" subtext="Currently in use" />
                  <Metric label="ICU Beds Available" value={summary.icuBeds} accent="#dc2626" subtext={`${summary.totalIcu || summary.icuBeds} total ICU capacity`} />
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                      <Typography variant="subtitle1" fontWeight={700}>Arrivals Awaiting Confirmation</Typography>
                      <Button size="small" onClick={() => navigate('/hospital-manager/arrivals')}>View All</Button>
                    </Stack>
                    {awaitingArrivals.length === 0 ? (
                      <EmptyState title="No pending arrivals" message="Reported patient arrivals will appear here." />
                    ) : (
                      <Stack spacing={1}>
                        {awaitingArrivals.slice(0, 5).map(m => (
                          <Paper key={m.id} variant="outlined" sx={{ p: 1.5 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Box>
                                <Typography variant="body2" fontWeight={700}>{m.missionCode} → {m.destinationHospitalName}</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {m.disasterType} • Team: {m.teamName || 'Assigned'} • Reported {timeText(m.arrivalReportedAt)}
                                </Typography>
                              </Box>
                              <Button size="small" variant="contained" color="success" onClick={() => setConfirmMission(m)}>
                                Confirm
                              </Button>
                            </Stack>
                          </Paper>
                        ))}
                      </Stack>
                    )}
                  </Paper>

                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                      <Typography variant="subtitle1" fontWeight={700}>Recent Supply Requests</Typography>
                      <Button size="small" onClick={() => navigate('/hospital-manager/requests')}>Manage</Button>
                    </Stack>
                    {requests.length === 0 ? (
                      <EmptyState title="No supply requests" message="Request medical kits or medicines from warehouses." />
                    ) : (
                      <Stack spacing={1}>
                        {requests.slice(0, 5).map(r => (
                          <Paper key={r.id} variant="outlined" sx={{ p: 1.5 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Box>
                                <Typography variant="body2" fontWeight={700}>{r.resourceName} ({r.quantity} {r.unit})</Typography>
                                <Typography variant="caption" color="text.secondary">{r.deliveryLocation}</Typography>
                              </Box>
                              <StatusChip status={r.status} />
                            </Stack>
                          </Paper>
                        ))}
                      </Stack>
                    )}
                  </Paper>
                </Box>
              </Stack>
            )}

            {/* HOSPITAL MANAGEMENT */}
            {section === 'hospitals' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
                  <TextField
                    size="small" placeholder="Search hospitals by name or address…"
                    value={search} onChange={e => setSearch(e.target.value)}
                    InputProps={{ startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }}
                    sx={{ minWidth: 320 }}
                  />
                </Stack>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Hospital</b></TableCell>
                        <TableCell><b>Available Beds</b></TableCell>
                        <TableCell><b>ICU Beds</b></TableCell>
                        <TableCell><b>Doctors</b></TableCell>
                        <TableCell><b>Facilities</b></TableCell>
                        <TableCell><b>Contact</b></TableCell>
                        <TableCell align="right"><b>Action</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredHospitals.length === 0 ? (
                        <TableRow><TableCell colSpan={7}><EmptyState title="No hospitals found" /></TableCell></TableRow>
                      ) : filteredHospitals.map(h => (
                        <TableRow key={h.id} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700}>{h.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{h.address}</Typography>
                          </TableCell>
                          <TableCell>{h.availableBeds}</TableCell>
                          <TableCell>{h.icuBeds}</TableCell>
                          <TableCell>{h.doctorsAvailable}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.5}>
                              {h.ambulanceAvailable && <Chip size="small" label="Ambulance" color="info" variant="outlined" />}
                              {h.bloodBank && <Chip size="small" label="Blood Bank" color="error" variant="outlined" />}
                            </Stack>
                          </TableCell>
                          <TableCell>{h.contact || '—'}</TableCell>
                          <TableCell align="right">
                            <Button size="small" startIcon={<EditIcon />} onClick={() => openEditHospital(h)}>
                              Update
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            )}

            {/* INCOMING CASES */}
            {section === 'incoming' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Operation</b></TableCell>
                        <TableCell><b>Disaster</b></TableCell>
                        <TableCell><b>Rescue Team</b></TableCell>
                        <TableCell><b>Destination Hospital</b></TableCell>
                        <TableCell><b>Status</b></TableCell>
                        <TableCell><b>Arrival Reported</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {incomingMissions.length === 0 ? (
                        <TableRow><TableCell colSpan={6}><EmptyState title="No incoming hospital cases" message="Operations assigned to hospitals by Admin/Rescue Manager will appear here." /></TableCell></TableRow>
                      ) : incomingMissions.map(m => (
                        <TableRow key={m.id} hover>
                          <TableCell><b>{m.missionCode}</b></TableCell>
                          <TableCell>{m.disasterType} ({m.disasterSeverity || 'N/A'})</TableCell>
                          <TableCell>{m.teamName || '—'}</TableCell>
                          <TableCell>{m.destinationHospitalName || '—'}</TableCell>
                          <TableCell><StatusChip status={m.status} /></TableCell>
                          <TableCell>{timeText(m.arrivalReportedAt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            )}

            {/* PATIENT ARRIVALS */}
            {section === 'arrivals' && (
              <Stack spacing={2.5}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                    Awaiting Hospital Arrival Confirmation
                  </Typography>
                  {awaitingArrivals.length === 0 ? (
                    <EmptyState title="No arrivals awaiting confirmation" message="When Rescue Manager reports arrival at a hospital, confirm it here." />
                  ) : (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell><b>Operation</b></TableCell>
                            <TableCell><b>Hospital</b></TableCell>
                            <TableCell><b>Rescue Team</b></TableCell>
                            <TableCell><b>Reported At</b></TableCell>
                            <TableCell align="right"><b>Action</b></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {awaitingArrivals.map(m => (
                            <TableRow key={m.id} hover>
                              <TableCell><b>{m.missionCode}</b> — {m.disasterType}</TableCell>
                              <TableCell>{m.destinationHospitalName}</TableCell>
                              <TableCell>{m.teamName}</TableCell>
                              <TableCell>{timeText(m.arrivalReportedAt)}</TableCell>
                              <TableCell align="right">
                                <Button size="small" variant="contained" color="success" startIcon={<CheckCircleIcon />} onClick={() => setConfirmMission(m)}>
                                  Confirm Arrival
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                    Confirmed Hospital Arrival Records
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><b>Operation</b></TableCell>
                          <TableCell><b>Hospital</b></TableCell>
                          <TableCell><b>Confirmed By</b></TableCell>
                          <TableCell><b>Confirmed At</b></TableCell>
                          <TableCell><b>Status</b></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {incomingMissions.filter(m => m.arrivalConfirmedAt).length === 0 ? (
                          <TableRow><TableCell colSpan={5}><EmptyState title="No confirmed arrivals yet" /></TableCell></TableRow>
                        ) : incomingMissions.filter(m => m.arrivalConfirmedAt).map(m => (
                          <TableRow key={m.id}>
                            <TableCell><b>{m.missionCode}</b></TableCell>
                            <TableCell>{m.destinationHospitalName}</TableCell>
                            <TableCell>{m.arrivalConfirmedBy || '—'}</TableCell>
                            <TableCell>{timeText(m.arrivalConfirmedAt)}</TableCell>
                            <TableCell><StatusChip status={m.status} /></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </Stack>
            )}

            {/* RESOURCE REQUESTS */}
            {section === 'requests' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700}>Medical & Supply Requests</Typography>
                  <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setReqOpen(true)}>
                    New Supply Request
                  </Button>
                </Stack>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Supply</b></TableCell>
                        <TableCell><b>Quantity</b></TableCell>
                        <TableCell><b>Destination Hospital</b></TableCell>
                        <TableCell><b>Warehouse</b></TableCell>
                        <TableCell><b>Priority</b></TableCell>
                        <TableCell><b>Status</b></TableCell>
                        <TableCell><b>Requested</b></TableCell>
                        <TableCell align="right"><b>Action</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {requests.length === 0 ? (
                        <TableRow><TableCell colSpan={8}><EmptyState title="No supply requests yet" /></TableCell></TableRow>
                      ) : requests.map(r => (
                        <TableRow key={r.id} hover>
                          <TableCell><b>{r.resourceName}</b></TableCell>
                          <TableCell>{r.approvedQuantity || r.quantity} {r.unit}</TableCell>
                          <TableCell>{r.deliveryLocation}</TableCell>
                          <TableCell>{r.warehouseName || 'Pending assignment'}</TableCell>
                          <TableCell><Chip size="small" label={r.priority} /></TableCell>
                          <TableCell><StatusChip status={r.status} /></TableCell>
                          <TableCell>{timeText(r.requestedAt)}</TableCell>
                          <TableCell align="right">
                            {r.status === 'DISPATCHED' && (
                              <Button size="small" variant="contained" color="success" onClick={() => handleConfirmDelivery(r.id)}>
                                Confirm Delivery
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            )}

            {/* NOTIFICATIONS */}
            {section === 'notifications' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700}>Notifications ({unreadCount} unread)</Typography>
                  {unreadCount > 0 && <Button size="small" onClick={handleMarkAllRead}>Mark all read</Button>}
                </Stack>
                {notifications.length === 0 ? (
                  <EmptyState title="No notifications" />
                ) : (
                  <Stack spacing={1}>
                    {notifications.map(n => (
                      <Paper key={n.id} variant="outlined" sx={{ p: 1.5, bgcolor: n.read ? 'transparent' : 'action.hover' }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Box>
                            <Typography variant="body2" fontWeight={n.read ? 500 : 700}>{n.title}</Typography>
                            <Typography variant="caption" color="text.secondary">{n.message} • {timeText(n.createdAt)}</Typography>
                          </Box>
                          {!n.read && <Button size="small" onClick={() => handleMarkRead(n.id)}>Mark read</Button>}
                        </Stack>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Paper>
            )}

            {/* REPORTS */}
            {section === 'reports' && (
              <Stack spacing={2.5}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>Hospital Bed & ICU Occupancy Report</Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><b>Hospital</b></TableCell>
                          <TableCell><b>Available Beds</b></TableCell>
                          <TableCell><b>Occupied Beds</b></TableCell>
                          <TableCell><b>ICU Available</b></TableCell>
                          <TableCell><b>Utilization</b></TableCell>
                          <TableCell><b>Status</b></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(opsData?.hospitals || []).map(h => (
                          <TableRow key={h.id}>
                            <TableCell><b>{h.name}</b></TableCell>
                            <TableCell>{h.availableBeds}</TableCell>
                            <TableCell>{h.occupiedBeds}</TableCell>
                            <TableCell>{h.availableIcuBeds}</TableCell>
                            <TableCell sx={{ minWidth: 160 }}>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <LinearProgress variant="determinate" value={Math.min(100, h.bedUtilizationPercent || 0)} sx={{ flex: 1, height: 8, borderRadius: 4 }} />
                                <Typography variant="caption">{h.bedUtilizationPercent || 0}%</Typography>
                              </Stack>
                            </TableCell>
                            <TableCell><StatusChip status={h.status} /></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>

                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>Supply Utilization Summary</Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 2 }}>
                    <Metric label="Total Requests" value={requests.length} accent="#2563eb" />
                    <Metric label="Pending" value={requests.filter(r => r.status === 'PENDING').length} accent="#d97706" />
                    <Metric label="Dispatched" value={requests.filter(r => r.status === 'DISPATCHED').length} accent="#0284c7" />
                    <Metric label="Delivered" value={requests.filter(r => r.status === 'DELIVERED').length} accent="#16a34a" />
                  </Box>
                </Paper>
              </Stack>
            )}
          </>
        )}
      </Box>

      {/* Edit Hospital Dialog */}
      <Dialog open={!!editHospital} onClose={() => setEditHospital(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Hospital Details</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Hospital Name" value={hospForm.name} onChange={e => setHospForm(f => ({ ...f, name: e.target.value }))} fullWidth size="small" />
            <Stack direction="row" spacing={2}>
              <TextField label="Available Beds" type="number" value={hospForm.availableBeds} onChange={e => setHospForm(f => ({ ...f, availableBeds: e.target.value }))} fullWidth size="small" />
              <TextField label="ICU Beds" type="number" value={hospForm.icuBeds} onChange={e => setHospForm(f => ({ ...f, icuBeds: e.target.value }))} fullWidth size="small" />
              <TextField label="Doctors Available" type="number" value={hospForm.doctorsAvailable} onChange={e => setHospForm(f => ({ ...f, doctorsAvailable: e.target.value }))} fullWidth size="small" />
            </Stack>
            <TextField label="Contact" value={hospForm.contact} onChange={e => setHospForm(f => ({ ...f, contact: e.target.value }))} fullWidth size="small" />
            <TextField label="Address" value={hospForm.address} onChange={e => setHospForm(f => ({ ...f, address: e.target.value }))} fullWidth size="small" />
            <Stack direction="row" spacing={2}>
              <FormControlLabel control={<Switch checked={hospForm.ambulanceAvailable} onChange={e => setHospForm(f => ({ ...f, ambulanceAvailable: e.target.checked }))} />} label="Ambulance Available" />
              <FormControlLabel control={<Switch checked={hospForm.bloodBank} onChange={e => setHospForm(f => ({ ...f, bloodBank: e.target.checked }))} />} label="Blood Bank" />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditHospital(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveHospital} disabled={savingHosp}>Save Changes</Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Patient Arrival Dialog */}
      <Dialog open={!!confirmMission} onClose={() => setConfirmMission(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Confirm Patient Arrival</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Confirm arrival for <b>{confirmMission?.missionCode}</b> at <b>{confirmMission?.destinationHospitalName}</b>.
          </Typography>
          <TextField
            label="Patients Admitted (optional bed adjustment)"
            type="number"
            size="small"
            fullWidth
            value={patientCount}
            onChange={e => setPatientCount(e.target.value)}
            inputProps={{ min: 0 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmMission(null)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleConfirmArrival} disabled={confirming}>
            Confirm Arrival
          </Button>
        </DialogActions>
      </Dialog>

      {/* Request Medical Supplies Dialog */}
      <Dialog open={reqOpen} onClose={() => setReqOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Request Medical Supplies from Warehouse</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Target Hospital</InputLabel>
              <Select label="Target Hospital" value={reqForm.hospitalId} onChange={e => setReqForm(f => ({ ...f, hospitalId: e.target.value }))}>
                {hospitals.map(h => <MenuItem key={h.id} value={h.id}>{h.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel>Supply Item</InputLabel>
              <Select label="Supply Item" value={reqForm.resourceId} onChange={e => setReqForm(f => ({ ...f, resourceId: e.target.value }))}>
                {catalog.map(c => <MenuItem key={c.id} value={c.id}>{c.name} ({c.category} • {c.unit})</MenuItem>)}
              </Select>
            </FormControl>
            <Stack direction="row" spacing={2}>
              <TextField label="Quantity" type="number" size="small" fullWidth value={reqForm.quantity} onChange={e => setReqForm(f => ({ ...f, quantity: e.target.value }))} inputProps={{ min: 1 }} />
              <FormControl fullWidth size="small">
                <InputLabel>Priority</InputLabel>
                <Select label="Priority" value={reqForm.priority} onChange={e => setReqForm(f => ({ ...f, priority: e.target.value }))}>
                  <MenuItem value="CRITICAL">CRITICAL</MenuItem>
                  <MenuItem value="HIGH">HIGH</MenuItem>
                  <MenuItem value="MEDIUM">MEDIUM</MenuItem>
                  <MenuItem value="LOW">LOW</MenuItem>
                </Select>
              </FormControl>
            </Stack>
            <TextField label="Notes / Clinical Reason" size="small" fullWidth multiline rows={2} value={reqForm.description} onChange={e => setReqForm(f => ({ ...f, description: e.target.value }))} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReqOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateRequest} disabled={submittingReq}>Submit Request</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
