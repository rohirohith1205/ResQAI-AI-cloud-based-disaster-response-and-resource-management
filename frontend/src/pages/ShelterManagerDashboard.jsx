import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, FormControl, FormControlLabel, InputLabel, LinearProgress, MenuItem,
  Paper, Select, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography
} from '@mui/material'
import DashboardIcon from '@mui/icons-material/Dashboard'
import NightShelterIcon from '@mui/icons-material/NightShelter'
import GroupsIcon from '@mui/icons-material/Groups'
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
  shelterApi, shelterOperationsApi, missionApi,
  resourceRequestApi, warehouseApi, notificationApi
} from '../services/api'
import toast from 'react-hot-toast'

const navItems = [
  { key: 'dashboard', label: 'Overview', icon: DashboardIcon },
  { key: 'shelters', label: 'Shelter Management', icon: NightShelterIcon },
  { key: 'incoming', label: 'Incoming Evacuations', icon: GroupsIcon },
  { key: 'arrivals', label: 'Arrival Management', icon: FactCheckIcon },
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

export default function ShelterManagerDashboard() {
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
  const [shelters, setShelters] = useState([])
  const [incomingMissions, setIncomingMissions] = useState([])
  const [awaitingArrivals, setAwaitingArrivals] = useState([])
  const [requests, setRequests] = useState([])
  const [catalog, setCatalog] = useState([])
  const [notifications, setNotifications] = useState([])

  // Search & edit shelter
  const [search, setSearch] = useState('')
  const [editShelter, setEditShelter] = useState(null)
  const [shelterForm, setShelterForm] = useState({
    name: '', capacity: 0, occupancy: 0, medicalKits: 0,
    foodAvailable: true, waterAvailable: true, powerAvailable: true, contact: '', address: ''
  })
  const [savingShelter, setSavingShelter] = useState(false)

  // Arrival confirmation dialog
  const [confirmMission, setConfirmMission] = useState(null)
  const [evacueeCount, setEvacueeCount] = useState('10')
  const [confirming, setConfirming] = useState(false)

  // Resource request dialog
  const [reqOpen, setReqOpen] = useState(false)
  const [reqForm, setReqForm] = useState({
    resourceId: '', quantity: 50, priority: 'HIGH', shelterId: '', description: ''
  })
  const [submittingReq, setSubmittingReq] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [opsRes, shRes, incRes, arrRes, reqRes, catRes, notifRes] = await Promise.allSettled([
        shelterOperationsApi.getDashboard(),
        shelterApi.getAll(),
        missionApi.getIncomingShelterMissions(),
        missionApi.getShelterArrivalConfirmations(),
        resourceRequestApi.getAll(),
        warehouseApi.getCatalog(),
        notificationApi.getAll()
      ])
      if (opsRes.status === 'fulfilled') setOpsData(opsRes.value.data)
      if (shRes.status === 'fulfilled') setShelters(rows(shRes.value))
      if (incRes.status === 'fulfilled') setIncomingMissions(rows(incRes.value))
      if (arrRes.status === 'fulfilled') setAwaitingArrivals(rows(arrRes.value))
      if (reqRes.status === 'fulfilled') setRequests(rows(reqRes.value))
      if (catRes.status === 'fulfilled') setCatalog(rows(catRes.value))
      if (notifRes.status === 'fulfilled') setNotifications(rows(notifRes.value))
    } catch {
      setError('Unable to load shelter manager data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const summary = useMemo(() => {
    const totalShelters = shelters.length
    const totalCapacity = shelters.reduce((s, x) => s + (x.capacity || 0), 0)
    const currentOccupancy = shelters.reduce((s, x) => s + (x.occupancy || 0), 0)
    const availableCapacity = Math.max(0, totalCapacity - currentOccupancy)
    const nearlyFull = shelters.filter(s => s.capacity > 0 && (s.occupancy / s.capacity) >= 0.8 && s.occupancy < s.capacity).length
    const full = shelters.filter(s => s.capacity > 0 && s.occupancy >= s.capacity).length
    return { totalShelters, totalCapacity, currentOccupancy, availableCapacity, nearlyFull, full }
  }, [shelters])

  const filteredShelters = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return shelters
    return shelters.filter(s =>
      (s.name || '').toLowerCase().includes(q) ||
      (s.address || '').toLowerCase().includes(q)
    )
  }, [shelters, search])

  const openEditShelter = (s) => {
    setEditShelter(s)
    setShelterForm({
      name: s.name || '',
      capacity: s.capacity ?? 0,
      occupancy: s.occupancy ?? 0,
      medicalKits: s.medicalKits ?? 0,
      foodAvailable: !!s.foodAvailable,
      waterAvailable: !!s.waterAvailable,
      powerAvailable: !!s.powerAvailable,
      contact: s.contact || '',
      address: s.address || ''
    })
  }

  const handleSaveShelter = async () => {
    if (!editShelter) return
    setSavingShelter(true)
    try {
      await shelterApi.update(editShelter.id, {
        ...editShelter,
        ...shelterForm,
        capacity: Number(shelterForm.capacity),
        occupancy: Number(shelterForm.occupancy),
        medicalKits: Number(shelterForm.medicalKits)
      })
      toast.success(`Updated ${shelterForm.name}`)
      setEditShelter(null)
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to update shelter')
    } finally {
      setSavingShelter(false)
    }
  }

  const handleConfirmArrival = async () => {
    if (!confirmMission?.destinationShelterId) return
    setConfirming(true)
    try {
      const countNum = parseInt(evacueeCount, 10)
      await missionApi.confirmShelterArrival(
        confirmMission.id,
        confirmMission.destinationShelterId,
        Number.isFinite(countNum) && countNum > 0 ? countNum : null
      )
      toast.success(`Confirmed evacuee arrival for ${confirmMission.missionCode} and updated shelter occupancy`)
      setConfirmMission(null)
      setEvacueeCount('10')
      refresh()
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to confirm arrival')
    } finally {
      setConfirming(false)
    }
  }

  const handleCreateRequest = async () => {
    if (!reqForm.resourceId || !reqForm.shelterId || Number(reqForm.quantity) <= 0) {
      toast.error('Select a supply item, target shelter, and valid quantity')
      return
    }
    const target = shelters.find(s => String(s.id) === String(reqForm.shelterId))
    const deliveryLocation = target ? `${target.name}${target.address ? ` - ${target.address}` : ''}` : 'Shelter Facility'
    setSubmittingReq(true)
    try {
      await resourceRequestApi.create({
        resourceId: Number(reqForm.resourceId),
        quantity: Number(reqForm.quantity),
        priority: reqForm.priority,
        deliveryLocation,
        description: reqForm.description
      })
      toast.success('Shelter supply request submitted to Warehouse Manager')
      setReqOpen(false)
      setReqForm({ resourceId: '', quantity: 50, priority: 'HIGH', shelterId: '', description: '' })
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
              <Typography variant="caption" color="#94a3b8">Shelter Manager</Typography>
            </Box>
          </Stack>
        </Box>

        <Box sx={{ flex: 1, p: 1.25 }}>
          <Typography variant="overline" sx={{ px: 1.25, color: '#64748b', fontWeight: 700, fontSize: '0.68rem' }}>
            SHELTER OPERATIONS
          </Typography>
          <Stack spacing={0.5} sx={{ mt: 0.75 }}>
            {navItems.map(item => {
              const Icon = item.icon
              const active = section === item.key
              const path = item.key === 'dashboard' ? '/shelter-manager' : `/shelter-manager/${item.key}`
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
              {navItems.find(n => n.key === section)?.label || 'Shelter Manager'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Centralized shelter capacity, evacuee arrival confirmation, and relief supply coordination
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

        {loading && !shelters.length ? (
          <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* OVERVIEW */}
            {section === 'dashboard' && (
              <Stack spacing={3}>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 2 }}>
                  <Metric label="Total Shelters" value={summary.totalShelters} accent="#2563eb" subtext="Active relief shelters" />
                  <Metric label="Total Capacity" value={summary.totalCapacity} accent="#0284c7" subtext="Maximum evacuees" />
                  <Metric label="Current Occupancy" value={summary.currentOccupancy} accent="#ea580c" subtext="Currently sheltered" />
                  <Metric label="Available Capacity" value={summary.availableCapacity} accent="#16a34a" subtext="Open spots remaining" />
                  <Metric label="Nearly Full / Full" value={`${summary.nearlyFull} / ${summary.full}`} accent="#dc2626" subtext="≥80% / 100% occupied" />
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                      <Typography variant="subtitle1" fontWeight={700}>Evacuees Awaiting Confirmation</Typography>
                      <Button size="small" onClick={() => navigate('/shelter-manager/arrivals')}>View All</Button>
                    </Stack>
                    {awaitingArrivals.length === 0 ? (
                      <EmptyState title="No pending arrivals" message="Reported evacuee arrivals will appear here." />
                    ) : (
                      <Stack spacing={1}>
                        {awaitingArrivals.slice(0, 5).map(m => (
                          <Paper key={m.id} variant="outlined" sx={{ p: 1.5 }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Box>
                                <Typography variant="body2" fontWeight={700}>{m.missionCode} → {m.destinationShelterName}</Typography>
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
                      <Button size="small" onClick={() => navigate('/shelter-manager/requests')}>Manage</Button>
                    </Stack>
                    {requests.length === 0 ? (
                      <EmptyState title="No supply requests" message="Request food, water, blankets, or tents from warehouses." />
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

            {/* SHELTER MANAGEMENT */}
            {section === 'shelters' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
                  <TextField
                    size="small" placeholder="Search shelters by name or address…"
                    value={search} onChange={e => setSearch(e.target.value)}
                    InputProps={{ startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }}
                    sx={{ minWidth: 320 }}
                  />
                </Stack>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Shelter</b></TableCell>
                        <TableCell><b>Occupancy / Capacity</b></TableCell>
                        <TableCell><b>Available</b></TableCell>
                        <TableCell><b>Facilities</b></TableCell>
                        <TableCell><b>Medical Kits</b></TableCell>
                        <TableCell><b>Contact</b></TableCell>
                        <TableCell align="right"><b>Action</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredShelters.length === 0 ? (
                        <TableRow><TableCell colSpan={7}><EmptyState title="No shelters found" /></TableCell></TableRow>
                      ) : filteredShelters.map(s => (
                        <TableRow key={s.id} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700}>{s.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{s.address}</Typography>
                          </TableCell>
                          <TableCell>{s.occupancy} / {s.capacity}</TableCell>
                          <TableCell>{Math.max(0, (s.capacity || 0) - (s.occupancy || 0))}</TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={0.5}>
                              {s.foodAvailable && <Chip size="small" label="Food" color="success" variant="outlined" />}
                              {s.waterAvailable && <Chip size="small" label="Water" color="info" variant="outlined" />}
                              {s.powerAvailable && <Chip size="small" label="Power" color="warning" variant="outlined" />}
                            </Stack>
                          </TableCell>
                          <TableCell>{s.medicalKits}</TableCell>
                          <TableCell>{s.contact || '—'}</TableCell>
                          <TableCell align="right">
                            <Button size="small" startIcon={<EditIcon />} onClick={() => openEditShelter(s)}>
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

            {/* INCOMING EVACUATIONS */}
            {section === 'incoming' && (
              <Paper variant="outlined" sx={{ p: 2 }}>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Operation</b></TableCell>
                        <TableCell><b>Disaster</b></TableCell>
                        <TableCell><b>Rescue Team</b></TableCell>
                        <TableCell><b>Destination Shelter</b></TableCell>
                        <TableCell><b>Status</b></TableCell>
                        <TableCell><b>Arrival Reported</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {incomingMissions.length === 0 ? (
                        <TableRow><TableCell colSpan={6}><EmptyState title="No incoming evacuations" message="Operations assigned to shelters by Admin/Rescue Manager will appear here." /></TableCell></TableRow>
                      ) : incomingMissions.map(m => (
                        <TableRow key={m.id} hover>
                          <TableCell><b>{m.missionCode}</b></TableCell>
                          <TableCell>{m.disasterType} ({m.disasterSeverity || 'N/A'})</TableCell>
                          <TableCell>{m.teamName || '—'}</TableCell>
                          <TableCell>{m.destinationShelterName || '—'}</TableCell>
                          <TableCell><StatusChip status={m.status} /></TableCell>
                          <TableCell>{timeText(m.arrivalReportedAt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            )}

            {/* ARRIVAL MANAGEMENT */}
            {section === 'arrivals' && (
              <Stack spacing={2.5}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                    Awaiting Evacuee Arrival Confirmation
                  </Typography>
                  {awaitingArrivals.length === 0 ? (
                    <EmptyState title="No arrivals awaiting confirmation" message="When Rescue Manager reports arrival at a shelter, confirm it here." />
                  ) : (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell><b>Operation</b></TableCell>
                            <TableCell><b>Shelter</b></TableCell>
                            <TableCell><b>Rescue Team</b></TableCell>
                            <TableCell><b>Reported At</b></TableCell>
                            <TableCell align="right"><b>Action</b></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {awaitingArrivals.map(m => (
                            <TableRow key={m.id} hover>
                              <TableCell><b>{m.missionCode}</b> — {m.disasterType}</TableCell>
                              <TableCell>{m.destinationShelterName}</TableCell>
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
                    Confirmed Evacuee Arrival Records
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><b>Operation</b></TableCell>
                          <TableCell><b>Shelter</b></TableCell>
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
                            <TableCell>{m.destinationShelterName}</TableCell>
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
                  <Typography variant="subtitle1" fontWeight={700}>Relief Supply Requests</Typography>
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
                        <TableCell><b>Destination Shelter</b></TableCell>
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
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>Shelter Occupancy & Readiness Report</Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><b>Shelter</b></TableCell>
                          <TableCell><b>Occupancy</b></TableCell>
                          <TableCell><b>Capacity</b></TableCell>
                          <TableCell><b>Available Space</b></TableCell>
                          <TableCell><b>Occupancy Rate</b></TableCell>
                          <TableCell><b>Status</b></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(opsData?.shelters || []).map(s => (
                          <TableRow key={s.id}>
                            <TableCell><b>{s.name}</b></TableCell>
                            <TableCell>{s.occupancy}</TableCell>
                            <TableCell>{s.capacity}</TableCell>
                            <TableCell>{s.availableSpace}</TableCell>
                            <TableCell sx={{ minWidth: 160 }}>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <LinearProgress variant="determinate" value={Math.min(100, s.occupancyPercent || 0)} sx={{ flex: 1, height: 8, borderRadius: 4 }} />
                                <Typography variant="caption">{s.occupancyPercent || 0}%</Typography>
                              </Stack>
                            </TableCell>
                            <TableCell><StatusChip status={s.status} /></TableCell>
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

      {/* Edit Shelter Dialog */}
      <Dialog open={!!editShelter} onClose={() => setEditShelter(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Update Shelter Details</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Shelter Name" value={shelterForm.name} onChange={e => setShelterForm(f => ({ ...f, name: e.target.value }))} fullWidth size="small" />
            <Stack direction="row" spacing={2}>
              <TextField label="Capacity" type="number" value={shelterForm.capacity} onChange={e => setShelterForm(f => ({ ...f, capacity: e.target.value }))} fullWidth size="small" />
              <TextField label="Current Occupancy" type="number" value={shelterForm.occupancy} onChange={e => setShelterForm(f => ({ ...f, occupancy: e.target.value }))} fullWidth size="small" />
              <TextField label="Medical Kits" type="number" value={shelterForm.medicalKits} onChange={e => setShelterForm(f => ({ ...f, medicalKits: e.target.value }))} fullWidth size="small" />
            </Stack>
            <TextField label="Contact" value={shelterForm.contact} onChange={e => setShelterForm(f => ({ ...f, contact: e.target.value }))} fullWidth size="small" />
            <TextField label="Address" value={shelterForm.address} onChange={e => setShelterForm(f => ({ ...f, address: e.target.value }))} fullWidth size="small" />
            <Stack direction="row" spacing={2}>
              <FormControlLabel control={<Switch checked={shelterForm.foodAvailable} onChange={e => setShelterForm(f => ({ ...f, foodAvailable: e.target.checked }))} />} label="Food Available" />
              <FormControlLabel control={<Switch checked={shelterForm.waterAvailable} onChange={e => setShelterForm(f => ({ ...f, waterAvailable: e.target.checked }))} />} label="Water Available" />
              <FormControlLabel control={<Switch checked={shelterForm.powerAvailable} onChange={e => setShelterForm(f => ({ ...f, powerAvailable: e.target.checked }))} />} label="Power Available" />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditShelter(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveShelter} disabled={savingShelter}>Save Changes</Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Evacuee Arrival Dialog */}
      <Dialog open={!!confirmMission} onClose={() => setConfirmMission(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Confirm Evacuee Arrival</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Confirm arrival for <b>{confirmMission?.missionCode}</b> at <b>{confirmMission?.destinationShelterName}</b>.
          </Typography>
          <TextField
            label="Evacuees Arrived (added to shelter occupancy)"
            type="number"
            size="small"
            fullWidth
            value={evacueeCount}
            onChange={e => setEvacueeCount(e.target.value)}
            inputProps={{ min: 0 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmMission(null)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleConfirmArrival} disabled={confirming}>
            Confirm & Update Occupancy
          </Button>
        </DialogActions>
      </Dialog>

      {/* Request Shelter Supplies Dialog */}
      <Dialog open={reqOpen} onClose={() => setReqOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Request Relief Supplies from Warehouse</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Target Shelter</InputLabel>
              <Select label="Target Shelter" value={reqForm.shelterId} onChange={e => setReqForm(f => ({ ...f, shelterId: e.target.value }))}>
                {shelters.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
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
            <TextField label="Notes / Relief Requirement" size="small" fullWidth multiline rows={2} value={reqForm.description} onChange={e => setReqForm(f => ({ ...f, description: e.target.value }))} />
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
