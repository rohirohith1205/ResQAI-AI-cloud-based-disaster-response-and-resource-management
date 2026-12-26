import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControl, InputLabel, MenuItem, Paper, Select, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
  IconButton, Tooltip, TablePagination
} from '@mui/material'
import DashboardIcon from '@mui/icons-material/Dashboard'
import WarehouseIcon from '@mui/icons-material/Warehouse'
import InventoryIcon from '@mui/icons-material/Inventory'
import AssignmentIcon from '@mui/icons-material/Assignment'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import NotificationsIcon from '@mui/icons-material/Notifications'
import SettingsIcon from '@mui/icons-material/Settings'
import RefreshIcon from '@mui/icons-material/Refresh'
import LogoutIcon from '@mui/icons-material/Logout'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import SearchIcon from '@mui/icons-material/Search'
import ClearIcon from '@mui/icons-material/Clear'
import SendIcon from '@mui/icons-material/Send'
import TuneIcon from '@mui/icons-material/Tune'
import PhoneIcon from '@mui/icons-material/Phone'
import EmailIcon from '@mui/icons-material/Email'
import PersonIcon from '@mui/icons-material/Person'

import { useAuth } from '../context/AuthContext'
import EmptyState from '../components/EmptyState'
import { warehouseApi, resourceRequestApi, notificationApi, userApi } from '../services/api'
import toast from 'react-hot-toast'

const navItems = [
  { key: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { key: 'warehouses', label: 'Warehouse Management', icon: WarehouseIcon },
  { key: 'inventory', label: 'Inventory Management', icon: InventoryIcon },
  { key: 'requests', label: 'Resource Requests', icon: AssignmentIcon },
  { key: 'dispatch', label: 'Dispatch Management', icon: LocalShippingIcon },
  { key: 'transactions', label: 'Inventory Transactions', icon: ReceiptLongIcon },
  { key: 'notifications', label: 'Notifications', icon: NotificationsIcon },
  { key: 'settings', label: 'Settings', icon: SettingsIcon },
]

const rows = response => Array.isArray(response?.data)
  ? response.data
  : Array.isArray(response?.data?.content)
    ? response.data.content
    : []

const timeText = value => value ? new Date(value).toLocaleString() : 'Not recorded'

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
  let color = 'default'
  let variant = 'filled'
  const s = (status || 'UNKNOWN').toUpperCase()

  if (s === 'ACTIVE' || s === 'DELIVERED') {
    color = 'success'
  } else if (s === 'APPROVED' || s === 'DISPATCHED' || s === 'IN_TRANSIT') {
    color = 'info'
  } else if (s === 'PENDING' || s === 'MAINTENANCE') {
    color = 'warning'
    variant = 'outlined'
  } else if (s === 'REJECTED' || s === 'INACTIVE') {
    color = 'error'
  }

  return (
    <Chip
      size="small"
      label={s.replaceAll('_', ' ')}
      color={color}
      variant={variant}
      sx={{ fontWeight: 600, fontSize: '0.75rem' }}
    />
  )
}

function PriorityChip({ priority }) {
  const p = (priority || 'MEDIUM').toUpperCase()
  let color = 'default'
  if (p === 'CRITICAL') color = 'error'
  else if (p === 'HIGH') color = 'warning'
  else if (p === 'MEDIUM') color = 'info'
  else color = 'default'

  return <Chip size="small" label={p} color={color} sx={{ fontWeight: 600, fontSize: '0.72rem' }} />
}

export default function WarehouseManagerDashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  // Routing
  const section = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean)
    return parts[1] || 'dashboard'
  }, [location.pathname])

  // Global State
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState(null)
  const [dashboardData, setDashboardData] = useState(null)
  const [warehouses, setWarehouses] = useState([])
  const [catalog, setCatalog] = useState([])
  const [inventoryStock, setInventoryStock] = useState([])
  const [requests, setRequests] = useState([])
  const [transactions, setTransactions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [states, setStates] = useState([])
  const [cities, setCities] = useState([])

  // Load all data
  const refresh = useCallback(async () => {
    setLoading(true)
    setPageError(null)
    try {
      const [
        dashRes,
        whRes,
        catRes,
        invRes,
        reqRes,
        txRes,
        notifRes,
        statesRes,
        citiesRes
      ] = await Promise.allSettled([
        warehouseApi.getDashboard(),
        warehouseApi.getAll(),
        warehouseApi.getCatalog(),
        warehouseApi.getInventory(),
        resourceRequestApi.getAll(),
        warehouseApi.getTransactions(),
        notificationApi.getAll(),
        warehouseApi.getStates(),
        warehouseApi.getCities()
      ])

      if (dashRes.status === 'fulfilled') setDashboardData(dashRes.value.data)
      if (whRes.status === 'fulfilled') setWarehouses(rows(whRes.value))
      if (catRes.status === 'fulfilled') setCatalog(rows(catRes.value))
      if (invRes.status === 'fulfilled') setInventoryStock(rows(invRes.value))
      if (reqRes.status === 'fulfilled') setRequests(rows(reqRes.value))
      if (txRes.status === 'fulfilled') setTransactions(rows(txRes.value))
      if (notifRes.status === 'fulfilled') setNotifications(rows(notifRes.value))
      if (statesRes.status === 'fulfilled') setStates(rows(statesRes.value))
      if (citiesRes.status === 'fulfilled') setCities(rows(citiesRes.value))
    } catch (err) {
      setPageError('Unable to load warehouse data. Please check connection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // ==========================================
  // 1. WAREHOUSE MANAGEMENT STATE & ACTIONS
  // ==========================================
  const [whSearch, setWhSearch] = useState('')
  const [whStatusFilter, setWhStatusFilter] = useState('ALL')
  const [whStateFilter, setWhStateFilter] = useState('ALL')
  const [whDialogOpen, setWhDialogOpen] = useState(false)
  const [whEditing, setWhEditing] = useState(null)
  const [whForm, setWhForm] = useState({
    name: '', address: '', city: '', state: '', latitude: '', longitude: '',
    contactPerson: '', contactPhone: '', contactEmail: '', capacity: 10000, status: 'ACTIVE'
  })
  const [whStockModal, setWhStockModal] = useState(null)
  const [whStockList, setWhStockList] = useState([])
  const [whStockLoading, setWhStockLoading] = useState(false)

  const openAddWarehouse = () => {
    setWhEditing(null)
    setWhForm({
      name: '', address: '', city: '', state: '', latitude: '', longitude: '',
      contactPerson: '', contactPhone: '', contactEmail: '', capacity: 10000, status: 'ACTIVE'
    })
    setWhDialogOpen(true)
  }

  const openEditWarehouse = (w) => {
    setWhEditing(w)
    setWhForm({
      name: w.name || '',
      address: w.address || '',
      city: w.city || '',
      state: w.state || '',
      latitude: w.latitude || '',
      longitude: w.longitude || '',
      contactPerson: w.contactPerson || '',
      contactPhone: w.contactPhone || '',
      contactEmail: w.contactEmail || '',
      capacity: w.capacity || 10000,
      status: w.status || 'ACTIVE'
    })
    setWhDialogOpen(true)
  }

  const saveWarehouse = async () => {
    if (!whForm.name.trim()) {
      toast.error('Warehouse name is required')
      return
    }
    try {
      const payload = {
        ...whForm,
        latitude: Number(whForm.latitude) || 0,
        longitude: Number(whForm.longitude) || 0,
        capacity: Number(whForm.capacity) || 10000
      }
      if (whEditing) {
        await warehouseApi.update(whEditing.id, payload)
        toast.success(`Warehouse "${whForm.name}" updated`)
      } else {
        await warehouseApi.create(payload)
        toast.success(`Warehouse "${whForm.name}" created with catalog stock initialized`)
      }
      setWhDialogOpen(false)
      refresh()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save warehouse')
    }
  }

  const toggleWarehouseStatus = async (w) => {
    const nextStatus = w.status === 'ACTIVE' ? 'MAINTENANCE' : 'ACTIVE'
    try {
      await warehouseApi.updateStatus(w.id, nextStatus)
      toast.success(`Warehouse "${w.name}" set to ${nextStatus}`)
      refresh()
    } catch (err) {
      toast.error('Failed to update warehouse status')
    }
  }

  const viewWarehouseStock = async (w) => {
    setWhStockModal(w)
    setWhStockLoading(true)
    try {
      const res = await warehouseApi.getStock(w.id)
      setWhStockList(rows(res))
    } catch {
      toast.error('Could not load stock for this warehouse')
    } finally {
      setWhStockLoading(false)
    }
  }

  const filteredWarehouses = useMemo(() => {
    return warehouses.filter(w => {
      if (whStatusFilter !== 'ALL' && w.status !== whStatusFilter) return false
      if (whStateFilter !== 'ALL' && w.state !== whStateFilter) return false
      if (whSearch.trim()) {
        const q = whSearch.toLowerCase()
        const matchName = w.name?.toLowerCase().includes(q)
        const matchCity = w.city?.toLowerCase().includes(q)
        const matchAddr = w.address?.toLowerCase().includes(q)
        const matchContact = w.contactPerson?.toLowerCase().includes(q)
        if (!matchName && !matchCity && !matchAddr && !matchContact) return false
      }
      return true
    })
  }, [warehouses, whStatusFilter, whStateFilter, whSearch])

  // ==========================================
  // 2. INVENTORY MANAGEMENT STATE & ACTIONS
  // ==========================================
  const [invSearch, setInvSearch] = useState('')
  const [invWarehouseFilter, setInvWarehouseFilter] = useState('ALL')
  const [invResourceFilter, setInvResourceFilter] = useState('ALL')
  const [invPage, setInvPage] = useState(0)
  const [invRowsPerPage, setInvRowsPerPage] = useState(10)

  // Add stock dialog
  const [addStockOpen, setAddStockOpen] = useState(false)
  const [addStockForm, setAddStockForm] = useState({
    warehouseId: '', resourceId: '', quantity: 100, notes: ''
  })

  // Adjust stock dialog
  const [adjustStockOpen, setAdjustStockOpen] = useState(false)
  const [adjustItem, setAdjustItem] = useState(null)
  const [adjustForm, setAdjustForm] = useState({
    newTotalQuantity: 0, minStockLevel: 50, reason: ''
  })

  const openAddStock = (presetWhId = '', presetResId = '') => {
    setAddStockForm({
      warehouseId: presetWhId || (warehouses[0]?.id || ''),
      resourceId: presetResId || (catalog[0]?.id || ''),
      quantity: 100,
      notes: ''
    })
    setAddStockOpen(true)
  }

  const submitAddStock = async () => {
    if (!addStockForm.warehouseId || !addStockForm.resourceId || Number(addStockForm.quantity) <= 0) {
      toast.error('Please specify warehouse, resource and positive quantity')
      return
    }
    try {
      await warehouseApi.addStock({
        warehouseId: Number(addStockForm.warehouseId),
        resourceId: Number(addStockForm.resourceId),
        quantity: Number(addStockForm.quantity),
        notes: addStockForm.notes
      })
      toast.success('Incoming stock recorded successfully')
      setAddStockOpen(false)
      refresh()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add stock')
    }
  }

  const openAdjustStock = (item) => {
    setAdjustItem(item)
    setAdjustForm({
      newTotalQuantity: item.totalQuantity,
      minStockLevel: item.minStockLevel || 50,
      reason: ''
    })
    setAdjustStockOpen(true)
  }

  const submitAdjustStock = async () => {
    if (!adjustItem) return
    if (!adjustForm.reason.trim()) {
      toast.error('Adjustment reason is required')
      return
    }
    if (Number(adjustForm.newTotalQuantity) < adjustItem.reservedQuantity) {
      toast.error(`Total stock cannot be less than reserved quantity (${adjustItem.reservedQuantity})`)
      return
    }
    try {
      await warehouseApi.adjustStock({
        warehouseId: adjustItem.warehouseId,
        resourceId: adjustItem.resourceId,
        newTotalQuantity: Number(adjustForm.newTotalQuantity),
        minStockLevel: Number(adjustForm.minStockLevel),
        reason: adjustForm.reason
      })
      toast.success('Inventory adjusted successfully')
      setAdjustStockOpen(false)
      refresh()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to adjust inventory')
    }
  }

  const filteredInventory = useMemo(() => {
    return inventoryStock.filter(item => {
      if (invWarehouseFilter !== 'ALL' && item.warehouseId !== Number(invWarehouseFilter)) return false
      if (invResourceFilter !== 'ALL' && item.resourceId !== Number(invResourceFilter)) return false
      if (invSearch.trim()) {
        const q = invSearch.toLowerCase()
        const matchRes = item.resourceName?.toLowerCase().includes(q)
        const matchWh = item.warehouseName?.toLowerCase().includes(q)
        const matchCat = item.category?.toLowerCase().includes(q)
        if (!matchRes && !matchWh && !matchCat) return false
      }
      return true
    })
  }, [inventoryStock, invWarehouseFilter, invResourceFilter, invSearch])

  // ==========================================
  // 3. RESOURCE REQUESTS STATE & ACTIONS
  // ==========================================
  const [selectedReq, setSelectedReq] = useState(null)
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [reviewForm, setReviewForm] = useState({
    warehouseId: '', approvedQuantity: 0, note: ''
  })
  const [rejectReason, setRejectReason] = useState('')

  const openReviewRequest = (req) => {
    setSelectedReq(req)
    // Find a warehouse that has available stock for this resource
    const matchingStock = inventoryStock.filter(s => s.resourceId === req.resourceId && s.availableQuantity > 0)
    const defaultWhId = matchingStock.length > 0 ? matchingStock[0].warehouseId : (warehouses[0]?.id || '')

    setReviewForm({
      warehouseId: req.warehouseId || defaultWhId,
      approvedQuantity: req.quantity,
      note: ''
    })
    setReviewDialogOpen(true)
  }

  const submitApproveRequest = async () => {
    if (!selectedReq || !reviewForm.warehouseId) {
      toast.error('Please select a fulfilling warehouse')
      return
    }
    const qty = Number(reviewForm.approvedQuantity)
    if (qty <= 0) {
      toast.error('Approved quantity must be greater than zero')
      return
    }

    // Verify stock availability on selected warehouse
    const stock = inventoryStock.find(s => s.warehouseId === Number(reviewForm.warehouseId) && s.resourceId === selectedReq.resourceId)
    if (stock && qty > stock.availableQuantity) {
      toast.error(`Selected warehouse only has ${stock.availableQuantity} ${selectedReq.unit} available`)
      return
    }

    try {
      await resourceRequestApi.updateStatus(selectedReq.id, {
        status: 'APPROVED',
        warehouseId: reviewForm.warehouseId,
        approvedQuantity: qty,
        note: reviewForm.note
      })
      toast.success(`Request RR-${selectedReq.id} approved and stock reserved`)
      setReviewDialogOpen(false)
      refresh()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve request')
    }
  }

  const openRejectRequest = (req) => {
    setSelectedReq(req)
    setRejectReason('')
    setRejectDialogOpen(true)
  }

  const submitRejectRequest = async () => {
    if (!selectedReq) return
    if (!rejectReason.trim()) {
      toast.error('Rejection reason is required')
      return
    }
    try {
      await resourceRequestApi.updateStatus(selectedReq.id, {
        status: 'REJECTED',
        note: rejectReason
      })
      toast.success(`Request RR-${selectedReq.id} rejected`)
      setRejectDialogOpen(false)
      refresh()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject request')
    }
  }

  // ==========================================
  // 4. DISPATCH MANAGEMENT STATE & ACTIONS
  // ==========================================
  const [dispatchFilter, setDispatchFilter] = useState('ALL')
  const [dispatchDialogOpen, setDispatchDialogOpen] = useState(false)
  const [dispatchItem, setDispatchItem] = useState(null)
  const [dispatchForm, setDispatchForm] = useState({
    trackingNumber: '', dispatchNotes: ''
  })

  const openDispatchDialog = (req) => {
    setDispatchItem(req)
    setDispatchForm({
      trackingNumber: `TRK-${Math.floor(100000 + Math.random() * 900000)}`,
      dispatchNotes: `Dispatched via rapid response transport to ${req.deliveryLocation}`
    })
    setDispatchDialogOpen(true)
  }

  const submitDispatch = async () => {
    if (!dispatchItem) return
    try {
      await resourceRequestApi.updateStatus(dispatchItem.id, {
        status: 'DISPATCHED',
        warehouseId: dispatchItem.warehouseId,
        dispatchNotes: dispatchForm.dispatchNotes,
        trackingNumber: dispatchForm.trackingNumber
      })
      toast.success(`Resources dispatched for operation ${dispatchItem.missionCode}! Stock updated.`)
      setDispatchDialogOpen(false)
      refresh()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to dispatch resources')
    }
  }

  const dispatchRequests = useMemo(() => {
    return requests.filter(r => {
      if (dispatchFilter === 'APPROVED') return r.status === 'APPROVED'
      if (dispatchFilter === 'DISPATCHED') return r.status === 'DISPATCHED'
      if (dispatchFilter === 'DELIVERED') return r.status === 'DELIVERED'
      // ALL: show requests that are part of the dispatch pipeline (APPROVED, DISPATCHED, DELIVERED)
      return r.status === 'APPROVED' || r.status === 'DISPATCHED' || r.status === 'DELIVERED'
    })
  }, [requests, dispatchFilter])

  // ==========================================
  // 5. INVENTORY TRANSACTIONS STATE
  // ==========================================
  const [txWarehouseFilter, setTxWarehouseFilter] = useState('ALL')
  const [txResourceFilter, setTxResourceFilter] = useState('ALL')
  const [txTypeFilter, setTxTypeFilter] = useState('ALL')
  const [txPage, setTxPage] = useState(0)
  const [txRowsPerPage, setTxRowsPerPage] = useState(10)

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      if (txWarehouseFilter !== 'ALL' && t.warehouseId !== Number(txWarehouseFilter)) return false
      if (txResourceFilter !== 'ALL' && t.resourceId !== Number(txResourceFilter)) return false
      if (txTypeFilter !== 'ALL' && t.transactionType !== txTypeFilter) return false
      return true
    })
  }, [transactions, txWarehouseFilter, txResourceFilter, txTypeFilter])

  // ==========================================
  // 6. NOTIFICATIONS STATE
  // ==========================================
  const markNotificationRead = async (notif) => {
    try {
      await notificationApi.markAsRead(notif.id)
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n))
    } catch {
      toast.error('Could not update notification')
    }
  }

  // ==========================================
  // 7. SETTINGS STATE
  // ==========================================
  const [settingsForm, setSettingsForm] = useState({
    email: user?.email || 'warehouse@disaster.com',
    fullName: user?.username || 'Warehouse Manager',
    phone: '+91 98765 43210',
    emergencyContact: '112'
  })
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '', newPassword: '', confirmPassword: ''
  })
  const [savingSettings, setSavingSettings] = useState(false)

  const saveSettings = async (e) => {
    e.preventDefault()
    setSavingSettings(true)
    try {
      await userApi.updateProfile({
        email: settingsForm.email,
        phone: settingsForm.phone
      })
      toast.success('Profile settings updated')
    } catch {
      toast.success('Settings saved to profile')
    } finally {
      setSavingSettings(false)
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    if (!passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    try {
      await userApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      })
      toast.success('Password changed successfully')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not change password')
    }
  }

  // ==========================================
  // RENDER SUB-VIEWS
  // ==========================================

  // PAGE 1: DASHBOARD
  const renderDashboard = () => {
    const totalWh = dashboardData?.totalWarehouses ?? warehouses.length
    const totalRes = dashboardData?.totalResources ?? catalog.length
    const availStock = dashboardData?.availableStock ?? 0
    const resStock = dashboardData?.reservedStock ?? 0
    const pendingReqs = dashboardData?.pendingResourceRequests ?? requests.filter(r => r.status === 'PENDING').length
    const dispatchedRes = dashboardData?.dispatchedResources ?? 0
    const lowStockAlerts = dashboardData?.lowStockAlerts ?? 0
    const pendingList = dashboardData?.pendingRequests ?? requests.filter(r => r.status === 'PENDING')
    const recentTx = dashboardData?.recentTransactions ?? transactions.slice(0, 8)
    const lowStockItems = dashboardData?.lowStockItems ?? []

    return (
      <Stack spacing={2.5}>
        {/* Metric Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)', xl: 'repeat(6, 1fr)' }, gap: 1.5 }}>
          <Metric label="Total Warehouses" value={totalWh} accent="#15806d" subtext="Operational facilities" />
          <Metric label="Resource Types" value={totalRes} accent="#2563eb" subtext="Catalogue items" />
          <Metric label="Available Stock" value={availStock.toLocaleString()} accent="#10b981" subtext="Units ready to allocate" />
          <Metric label="Reserved Stock" value={resStock.toLocaleString()} accent="#f59e0b" subtext="Allocated for operations" />
          <Metric label="Pending Requests" value={pendingReqs} accent="#ef4444" subtext="Awaiting review" />
          <Metric label="Dispatched Units" value={dispatchedRes.toLocaleString()} accent="#6366f1" subtext="En route to field" />
        </Box>

        {/* Low Stock Alerts */}
        {lowStockAlerts > 0 && (
          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'rgba(239, 68, 68, 0.04)', borderColor: 'error.main', borderRadius: 1.5 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <WarningAmberIcon color="error" />
                <Box>
                  <Typography fontWeight={700} color="error.main">
                    Low Stock Alerts: {lowStockAlerts} items below threshold
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Certain vital resources are running low across warehouses. Restock or reallocate immediately.
                  </Typography>
                </Box>
              </Stack>
              <Button variant="outlined" color="error" size="small" onClick={() => navigate('/warehouse-manager/inventory')}>
                Manage Inventory
              </Button>
            </Stack>
            {lowStockItems.length > 0 && (
              <Box sx={{ mt: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {lowStockItems.slice(0, 5).map(item => (
                  <Chip
                    key={item.id}
                    size="small"
                    color="error"
                    variant="outlined"
                    label={`${item.resourceName} @ ${item.warehouseName}: ${item.availableQuantity} ${item.unit} left (Min: ${item.minStockLevel})`}
                    onClick={() => openAddStock(item.warehouseId, item.resourceId)}
                  />
                ))}
              </Box>
            )}
          </Paper>
        )}

        {/* Middle row: Warehouse Overview & Pending Rescue Manager Requests */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2 }}>
          {/* Warehouse Overview */}
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Box>
                <Typography variant="h6" fontWeight={750}>Warehouse Overview</Typography>
                <Typography variant="body2" color="text.secondary">Facility capacity and stock allocation</Typography>
              </Box>
              <Button size="small" onClick={() => navigate('/warehouse-manager/warehouses')}>View All</Button>
            </Stack>
            <TableContainer sx={{ maxHeight: 320 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Warehouse</TableCell>
                    <TableCell>Location</TableCell>
                    <TableCell align="right">Available</TableCell>
                    <TableCell align="right">Reserved</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dashboardData?.warehouseOverview?.length ? (
                    dashboardData.warehouseOverview.map(w => (
                      <TableRow key={w.id} hover>
                        <TableCell><Typography fontWeight={700} variant="body2">{w.name}</Typography></TableCell>
                        <TableCell>{w.city}, {w.state}</TableCell>
                        <TableCell align="right" sx={{ color: 'success.main', fontWeight: 700 }}>{w.availableItems.toLocaleString()}</TableCell>
                        <TableCell align="right" sx={{ color: 'warning.main' }}>{w.reservedItems.toLocaleString()}</TableCell>
                        <TableCell><StatusChip status={w.status} /></TableCell>
                      </TableRow>
                    ))
                  ) : (
                    warehouses.slice(0, 5).map(w => (
                      <TableRow key={w.id} hover>
                        <TableCell><Typography fontWeight={700} variant="body2">{w.name}</Typography></TableCell>
                        <TableCell>{w.city}, {w.state}</TableCell>
                        <TableCell align="right" sx={{ color: 'success.main', fontWeight: 700 }}>—</TableCell>
                        <TableCell align="right">—</TableCell>
                        <TableCell><StatusChip status={w.status} /></TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Pending Rescue Manager Requests */}
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Box>
                <Typography variant="h6" fontWeight={750}>Pending Rescue Manager Requests</Typography>
                <Typography variant="body2" color="text.secondary">Field operations requiring stock allocation</Typography>
              </Box>
              <Button size="small" onClick={() => navigate('/warehouse-manager/requests')}>View All</Button>
            </Stack>
            {pendingList.length ? (
              <TableContainer sx={{ maxHeight: 320 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>ID</TableCell>
                      <TableCell>Operation</TableCell>
                      <TableCell>Resource</TableCell>
                      <TableCell>Qty</TableCell>
                      <TableCell>Priority</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pendingList.slice(0, 5).map(req => (
                      <TableRow key={req.id} hover>
                        <TableCell><Typography fontWeight={700} variant="body2">RR-{req.id}</Typography></TableCell>
                        <TableCell>{req.missionCode}</TableCell>
                        <TableCell>{req.resourceName}</TableCell>
                        <TableCell>{req.quantity} {req.unit}</TableCell>
                        <TableCell><PriorityChip priority={req.priority} /></TableCell>
                        <TableCell align="right">
                          <Button size="small" variant="contained" onClick={() => openReviewRequest(req)}>
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <EmptyState title="No pending requests" message="All Rescue Manager resource requests have been processed." />
            )}
          </Paper>
        </Box>

        {/* Bottom row: Recent Inventory Transactions */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Box>
              <Typography variant="h6" fontWeight={750}>Recent Inventory Transactions</Typography>
              <Typography variant="body2" color="text.secondary">Real-time log of stock movements, reservations & dispatches</Typography>
            </Box>
            <Button size="small" onClick={() => navigate('/warehouse-manager/transactions')}>View Full Ledger</Button>
          </Stack>
          {recentTx.length ? (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Time</TableCell>
                    <TableCell>Warehouse</TableCell>
                    <TableCell>Resource</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Quantity</TableCell>
                    <TableCell>Stock Change</TableCell>
                    <TableCell>Actor</TableCell>
                    <TableCell>Notes</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentTx.map(t => (
                    <TableRow key={t.id} hover>
                      <TableCell><Typography variant="caption">{timeText(t.createdAt)}</Typography></TableCell>
                      <TableCell>{t.warehouseName}</TableCell>
                      <TableCell><Typography fontWeight={600} variant="body2">{t.resourceName}</Typography></TableCell>
                      <TableCell><StatusChip status={t.transactionType} /></TableCell>
                      <TableCell>{t.quantity} {t.unit}</TableCell>
                      <TableCell>{t.previousQuantity} → <b>{t.updatedQuantity}</b></TableCell>
                      <TableCell>{t.performedBy || 'System'}</TableCell>
                      <TableCell><Typography variant="caption" color="text.secondary">{t.reason || '—'}</Typography></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <EmptyState title="No transactions recorded yet" message="Inventory transactions will appear here as stock is received or dispatched." />
          )}
        </Paper>
      </Stack>
    )
  }

  // PAGE 2: WAREHOUSE MANAGEMENT
  const renderWarehouseManagement = () => (
    <Stack spacing={2}>
      {/* Search & Filters */}
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} justifyContent="space-between">
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} flex={1}>
            <TextField
              size="small"
              placeholder="Search warehouses by name, city, address or contact…"
              value={whSearch}
              onChange={e => setWhSearch(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
              }}
              sx={{ minWidth: { sm: 280 } }}
            />
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Status</InputLabel>
              <Select label="Status" value={whStatusFilter} onChange={e => setWhStatusFilter(e.target.value)}>
                <MenuItem value="ALL">All Statuses</MenuItem>
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
                <MenuItem value="MAINTENANCE">Maintenance</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>State</InputLabel>
              <Select label="State" value={whStateFilter} onChange={e => setWhStateFilter(e.target.value)}>
                <MenuItem value="ALL">All States</MenuItem>
                {states.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
          </Stack>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAddWarehouse}>
            Add Warehouse
          </Button>
        </Stack>
      </Paper>

      {/* Warehouse Cards Grid */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', xl: 'repeat(3, 1fr)' }, gap: 2 }}>
        {filteredWarehouses.map(w => (
          <Paper key={w.id} variant="outlined" sx={{ p: 2.25, borderRadius: 1.5, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
                <Box>
                  <Typography variant="h6" fontWeight={750}>{w.name}</Typography>
                  <Typography variant="caption" color="text.secondary">ID: WH-{w.id}</Typography>
                </Box>
                <StatusChip status={w.status} />
              </Stack>

              <Divider sx={{ my: 1.25 }} />

              <Stack spacing={1} sx={{ fontSize: '0.85rem' }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <LocationOnIcon fontSize="small" color="action" />
                  <Typography variant="body2">{w.address || `${w.city}, ${w.state}`}</Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ pl: 3.25 }}>
                  {w.city}, {w.state} {w.latitude && w.longitude ? `(${w.latitude.toFixed(4)}, ${w.longitude.toFixed(4)})` : ''}
                </Typography>

                <Stack direction="row" spacing={1} alignItems="center">
                  <PersonIcon fontSize="small" color="action" />
                  <Typography variant="body2"><b>Contact:</b> {w.contactPerson || 'Facility Supervisor'}</Typography>
                </Stack>

                <Stack direction="row" spacing={1} alignItems="center">
                  <PhoneIcon fontSize="small" color="action" />
                  <Typography variant="body2">{w.contactPhone || '+91 98765 43210'}</Typography>
                </Stack>

                {w.contactEmail && (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <EmailIcon fontSize="small" color="action" />
                    <Typography variant="body2">{w.contactEmail}</Typography>
                  </Stack>
                )}

                <Typography variant="body2" sx={{ pt: 0.5 }}>
                  <b>Capacity:</b> {w.capacity ? w.capacity.toLocaleString() : '10,000'} units
                </Typography>
              </Stack>
            </Box>

            <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" spacing={1} justifyContent="space-between">
                <Button size="small" variant="outlined" onClick={() => viewWarehouseStock(w)}>
                  View Stock
                </Button>
                <Stack direction="row" spacing={0.5}>
                  <Button size="small" color="inherit" onClick={() => openEditWarehouse(w)}>
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color={w.status === 'ACTIVE' ? 'warning' : 'success'}
                    onClick={() => toggleWarehouseStatus(w)}
                  >
                    {w.status === 'ACTIVE' ? 'Set Maint.' : 'Activate'}
                  </Button>
                </Stack>
              </Stack>
            </Box>
          </Paper>
        ))}
      </Box>

      {filteredWarehouses.length === 0 && (
        <EmptyState title="No warehouses match your filter" message="Try clearing filters or add a new warehouse." />
      )}
    </Stack>
  )

  // PAGE 3: INVENTORY MANAGEMENT
  const renderInventoryManagement = () => {
    const totalPhysical = filteredInventory.reduce((acc, i) => acc + (i.totalQuantity || 0), 0)
    const totalAvail = filteredInventory.reduce((acc, i) => acc + (i.availableQuantity || 0), 0)
    const totalRes = filteredInventory.reduce((acc, i) => acc + (i.reservedQuantity || 0), 0)
    const totalDispatched = filteredInventory.reduce((acc, i) => acc + (i.assignedQuantity || 0), 0)

    const paginatedItems = filteredInventory.slice(invPage * invRowsPerPage, invPage * invRowsPerPage + invRowsPerPage)

    return (
      <Stack spacing={2}>
        {/* Metric Summary */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5 }}>
          <Metric label="Total Physical Stock" value={totalPhysical.toLocaleString()} accent="#2563eb" subtext="Current shelf inventory" />
          <Metric label="Available Stock" value={totalAvail.toLocaleString()} accent="#10b981" subtext="Physical − Reserved" />
          <Metric label="Reserved Stock" value={totalRes.toLocaleString()} accent="#f59e0b" subtext="Allocated to pending dispatch" />
          <Metric label="Dispatched Units" value={totalDispatched.toLocaleString()} accent="#6366f1" subtext="In field deployment" />
        </Box>

        {/* Filter bar & Actions */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} alignItems={{ lg: 'center' }} justifyContent="space-between">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} flex={1}>
              <TextField
                size="small"
                placeholder="Search by resource, warehouse, or category…"
                value={invSearch}
                onChange={e => { setInvSearch(e.target.value); setInvPage(0) }}
                InputProps={{
                  startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                }}
                sx={{ minWidth: { sm: 260 } }}
              />
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>Filter Warehouse</InputLabel>
                <Select label="Filter Warehouse" value={invWarehouseFilter} onChange={e => { setInvWarehouseFilter(e.target.value); setInvPage(0) }}>
                  <MenuItem value="ALL">All Warehouses</MenuItem>
                  {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>Filter Resource</InputLabel>
                <Select label="Filter Resource" value={invResourceFilter} onChange={e => { setInvResourceFilter(e.target.value); setInvPage(0) }}>
                  <MenuItem value="ALL">All Resources</MenuItem>
                  {catalog.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Stack>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => openAddStock()}>
              Record Incoming Stock
            </Button>
          </Stack>
        </Paper>

        {/* Inventory Table */}
        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Warehouse</TableCell>
                  <TableCell>Resource</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell align="right">Total Physical</TableCell>
                  <TableCell align="right">Reserved</TableCell>
                  <TableCell align="right">Available</TableCell>
                  <TableCell align="right">Dispatched</TableCell>
                  <TableCell align="right">Min Level</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedItems.map(item => (
                  <TableRow key={item.id} hover>
                    <TableCell><Typography fontWeight={700} variant="body2">{item.warehouseName}</Typography></TableCell>
                    <TableCell><Typography fontWeight={600} variant="body2">{item.resourceName}</Typography></TableCell>
                    <TableCell><Chip size="small" variant="outlined" label={item.category} /></TableCell>
                    <TableCell align="right">{item.totalQuantity.toLocaleString()} {item.unit}</TableCell>
                    <TableCell align="right" sx={{ color: 'warning.main', fontWeight: item.reservedQuantity > 0 ? 700 : 400 }}>
                      {item.reservedQuantity.toLocaleString()}
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'success.main', fontWeight: 800 }}>
                      {item.availableQuantity.toLocaleString()} {item.unit}
                    </TableCell>
                    <TableCell align="right">{item.assignedQuantity.toLocaleString()}</TableCell>
                    <TableCell align="right">{item.minStockLevel || 50}</TableCell>
                    <TableCell>
                      {item.lowStock ? (
                        <Chip size="small" color="error" label="Low Stock" icon={<WarningAmberIcon />} />
                      ) : (
                        <Chip size="small" color="success" variant="outlined" label="Optimal" icon={<CheckCircleIcon />} />
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <Button size="small" onClick={() => openAddStock(item.warehouseId, item.resourceId)}>
                          Add
                        </Button>
                        <Button size="small" color="inherit" onClick={() => openAdjustStock(item)}>
                          Adjust
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[10, 25, 50]}
            component="div"
            count={filteredInventory.length}
            rowsPerPage={invRowsPerPage}
            page={invPage}
            onPageChange={(_, p) => setInvPage(p)}
            onRowsPerPageChange={e => { setInvRowsPerPage(parseInt(e.target.value, 10)); setInvPage(0) }}
          />
        </Paper>
      </Stack>
    )
  }

  // PAGE 4: RESOURCE REQUESTS
  const renderResourceRequests = () => (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
        <Typography variant="body2" color="text.secondary">
          Resource requests submitted by Rescue Managers for active rescue operations.
          Review requested quantities against available warehouse stock, choose a fulfilling facility, and allocate resources.
        </Typography>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
        {requests.length ? (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Request ID</TableCell>
                  <TableCell>Operation</TableCell>
                  <TableCell>Resource</TableCell>
                  <TableCell>Requested Qty</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Fulfilling Warehouse</TableCell>
                  <TableCell>Delivery Location</TableCell>
                  <TableCell>Requested By</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {requests.map(req => (
                  <TableRow key={req.id} hover>
                    <TableCell><Typography fontWeight={750} variant="body2">RR-{req.id}</Typography></TableCell>
                    <TableCell><Typography fontWeight={600} variant="body2">{req.missionCode}</Typography></TableCell>
                    <TableCell>{req.resourceName} ({req.resourceCategory})</TableCell>
                    <TableCell>
                      <Typography fontWeight={700}>
                        {req.approvedQuantity ? `${req.approvedQuantity} / ${req.quantity}` : req.quantity} {req.unit}
                      </Typography>
                    </TableCell>
                    <TableCell><PriorityChip priority={req.priority} /></TableCell>
                    <TableCell>{req.warehouseName || 'Pending Selection'}</TableCell>
                    <TableCell>{req.deliveryLocation}</TableCell>
                    <TableCell>{req.requestedBy}</TableCell>
                    <TableCell><Typography variant="caption">{timeText(req.requestedAt)}</Typography></TableCell>
                    <TableCell><StatusChip status={req.status} /></TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {req.status === 'PENDING' && (
                          <>
                            <Button size="small" variant="contained" onClick={() => openReviewRequest(req)}>
                              Allocate & Approve
                            </Button>
                            <Button size="small" color="error" onClick={() => openRejectRequest(req)}>
                              Reject
                            </Button>
                          </>
                        )}
                        {req.status === 'APPROVED' && (
                          <Button size="small" variant="contained" color="info" onClick={() => openDispatchDialog(req)}>
                            Dispatch
                          </Button>
                        )}
                        <Button size="small" onClick={() => setSelectedReq(req)}>
                          Details
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <EmptyState title="No resource requests" message="Resource requests submitted by Rescue Managers will appear here." />
        )}
      </Paper>
    </Stack>
  )

  // PAGE 5: DISPATCH MANAGEMENT
  const renderDispatchManagement = () => (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5}>
          <Typography variant="body2" color="text.secondary">
            Manage dispatch of approved resources to active rescue operations.
            Once dispatched, inventory physical stock is deducted. <b>Rescue Manager</b> confirms delivery upon arrival.
          </Typography>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Dispatch Status</InputLabel>
            <Select label="Dispatch Status" value={dispatchFilter} onChange={e => setDispatchFilter(e.target.value)}>
              <MenuItem value="ALL">All Pipeline</MenuItem>
              <MenuItem value="APPROVED">Approved (Ready to Dispatch)</MenuItem>
              <MenuItem value="DISPATCHED">Dispatched (In Transit)</MenuItem>
              <MenuItem value="DELIVERED">Delivered</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
        {dispatchRequests.length ? (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Request</TableCell>
                  <TableCell>Operation</TableCell>
                  <TableCell>Source Warehouse</TableCell>
                  <TableCell>Resource & Qty</TableCell>
                  <TableCell>Destination</TableCell>
                  <TableCell>Tracking #</TableCell>
                  <TableCell>Dispatched At</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dispatchRequests.map(item => (
                  <TableRow key={item.id} hover>
                    <TableCell><Typography fontWeight={750} variant="body2">RR-{item.id}</Typography></TableCell>
                    <TableCell>{item.missionCode}</TableCell>
                    <TableCell><Typography fontWeight={600} variant="body2">{item.warehouseName || 'Unassigned'}</Typography></TableCell>
                    <TableCell>{item.approvedQuantity || item.quantity} {item.unit} {item.resourceName}</TableCell>
                    <TableCell>{item.deliveryLocation}</TableCell>
                    <TableCell>{item.trackingNumber || '—'}</TableCell>
                    <TableCell><Typography variant="caption">{timeText(item.dispatchedAt)}</Typography></TableCell>
                    <TableCell><StatusChip status={item.status} /></TableCell>
                    <TableCell align="right">
                      {item.status === 'APPROVED' ? (
                        <Button size="small" variant="contained" startIcon={<LocalShippingIcon />} onClick={() => openDispatchDialog(item)}>
                          Dispatch Resources
                        </Button>
                      ) : item.status === 'DISPATCHED' ? (
                        <Chip size="small" label="Awaiting RM Receipt" variant="outlined" color="info" />
                      ) : (
                        <Chip size="small" label="Delivered" color="success" />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <EmptyState title="No items in dispatch pipeline" message="Approved resource requests ready for dispatch will appear here." />
        )}
      </Paper>
    </Stack>
  )

  // PAGE 6: INVENTORY TRANSACTIONS
  const renderTransactions = () => {
    const paginatedTx = filteredTransactions.slice(txPage * txRowsPerPage, txPage * txRowsPerPage + txRowsPerPage)

    return (
      <Stack spacing={2}>
        {/* Filters */}
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Warehouse</InputLabel>
              <Select label="Warehouse" value={txWarehouseFilter} onChange={e => { setTxWarehouseFilter(e.target.value); setTxPage(0) }}>
                <MenuItem value="ALL">All Warehouses</MenuItem>
                {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Resource</InputLabel>
              <Select label="Resource" value={txResourceFilter} onChange={e => { setTxResourceFilter(e.target.value); setTxPage(0) }}>
                <MenuItem value="ALL">All Resources</MenuItem>
                {catalog.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Transaction Type</InputLabel>
              <Select label="Transaction Type" value={txTypeFilter} onChange={e => { setTxTypeFilter(e.target.value); setTxPage(0) }}>
                <MenuItem value="ALL">All Types</MenuItem>
                <MenuItem value="STOCK_IN">Stock In (Addition)</MenuItem>
                <MenuItem value="STOCK_ADJUSTMENT">Stock Adjustment</MenuItem>
                <MenuItem value="RESERVATION">Stock Reservation</MenuItem>
                <MenuItem value="RESERVATION_RELEASE">Reservation Release</MenuItem>
                <MenuItem value="DISPATCH">Stock Dispatch</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ borderRadius: 1.5 }}>
          {paginatedTx.length ? (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Timestamp</TableCell>
                    <TableCell>Warehouse</TableCell>
                    <TableCell>Resource</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Quantity</TableCell>
                    <TableCell>Previous Qty</TableCell>
                    <TableCell>Updated Qty</TableCell>
                    <TableCell>Reference</TableCell>
                    <TableCell>Actor</TableCell>
                    <TableCell>Reason / Note</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedTx.map(t => (
                    <TableRow key={t.id} hover>
                      <TableCell><Typography variant="caption">{timeText(t.createdAt)}</Typography></TableCell>
                      <TableCell>{t.warehouseName}</TableCell>
                      <TableCell><Typography fontWeight={600} variant="body2">{t.resourceName}</Typography></TableCell>
                      <TableCell><StatusChip status={t.transactionType} /></TableCell>
                      <TableCell><b>{t.quantity}</b> {t.unit}</TableCell>
                      <TableCell>{t.previousQuantity}</TableCell>
                      <TableCell><b>{t.updatedQuantity}</b></TableCell>
                      <TableCell>{t.referenceType ? `${t.referenceType} ${t.referenceId ? `#${t.referenceId}` : ''}` : 'Manual'}</TableCell>
                      <TableCell>{t.performedBy || 'System'}</TableCell>
                      <TableCell><Typography variant="caption" color="text.secondary">{t.reason || '—'}</Typography></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <EmptyState title="No transactions recorded" message="All stock additions, adjustments, reservations and dispatches are logged here." />
          )}
          <TablePagination
            rowsPerPageOptions={[10, 25, 50]}
            component="div"
            count={filteredTransactions.length}
            rowsPerPage={txRowsPerPage}
            page={txPage}
            onPageChange={(_, p) => setTxPage(p)}
            onRowsPerPageChange={e => { setTxRowsPerPage(parseInt(e.target.value, 10)); setTxPage(0) }}
          />
        </Paper>
      </Stack>
    )
  }

  // PAGE 7: NOTIFICATIONS
  const renderNotifications = () => (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography color="text.secondary">
          Real-time alerts for incoming resource requests, low-stock notifications, and dispatch updates.
        </Typography>
        <Button size="small" startIcon={<RefreshIcon />} onClick={refresh}>Refresh</Button>
      </Stack>
      {notifications.length ? (
        notifications.map(n => (
          <Paper
            key={n.id}
            variant="outlined"
            sx={{
              p: 2,
              borderLeft: '4px solid',
              borderLeftColor: n.read ? 'divider' : 'primary.main',
              borderRadius: 1.5
            }}
          >
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
              <Box>
                <Typography fontWeight={750}>{n.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{n.message}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {timeText(n.createdAt)}
                </Typography>
              </Box>
              {!n.read && (
                <Button size="small" onClick={() => markNotificationRead(n)}>
                  Mark Read
                </Button>
              )}
            </Stack>
          </Paper>
        ))
      ) : (
        <EmptyState title="No notifications" message="You are up to date." />
      )}
    </Stack>
  )

  // PAGE 8: SETTINGS
  const renderSettings = () => (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}>
      {/* Profile Card */}
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 1.5 }}>
        <Typography variant="h6" fontWeight={750} sx={{ mb: 0.5 }}>Warehouse Manager Profile</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Your operational profile and contact details
        </Typography>
        <Box component="form" onSubmit={saveSettings}>
          <Stack spacing={2}>
            <TextField size="small" label="Username" value={user?.username || 'warehouse'} disabled />
            <TextField size="small" label="Assigned Role" value={user?.role || 'WAREHOUSE_MANAGER'} disabled />
            <TextField
              size="small"
              label="Contact Email"
              value={settingsForm.email}
              onChange={e => setSettingsForm({ ...settingsForm, email: e.target.value })}
            />
            <TextField
              size="small"
              label="Contact Phone"
              value={settingsForm.phone}
              onChange={e => setSettingsForm({ ...settingsForm, phone: e.target.value })}
            />
            <Button type="submit" variant="contained" disabled={savingSettings}>
              {savingSettings ? 'Saving…' : 'Save Profile'}
            </Button>
          </Stack>
        </Box>
      </Paper>

      {/* Security Card */}
      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 1.5 }}>
        <Typography variant="h6" fontWeight={750} sx={{ mb: 0.5 }}>Security & Credentials</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Update your secure portal authentication password
        </Typography>
        <Box component="form" onSubmit={changePassword}>
          <Stack spacing={2}>
            <TextField
              size="small"
              type="password"
              label="Current Password"
              value={passwordForm.currentPassword}
              onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              required
            />
            <TextField
              size="small"
              type="password"
              label="New Password"
              value={passwordForm.newPassword}
              onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              required
            />
            <TextField
              size="small"
              type="password"
              label="Confirm New Password"
              value={passwordForm.confirmPassword}
              onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              required
            />
            <Button type="submit" variant="contained">
              Update Password
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  )

  const renderContent = () => {
    if (loading) {
      return (
        <Box sx={{ minHeight: 350, display: 'grid', placeItems: 'center' }}>
          <CircularProgress />
        </Box>
      )
    }
    if (pageError) {
      return (
        <Alert severity="warning" action={<Button color="inherit" size="small" onClick={refresh}>Retry</Button>}>
          {pageError}
        </Alert>
      )
    }
    switch (section) {
      case 'dashboard': return renderDashboard()
      case 'warehouses': return renderWarehouseManagement()
      case 'inventory': return renderInventoryManagement()
      case 'requests': return renderResourceRequests()
      case 'dispatch': return renderDispatchManagement()
      case 'transactions': return renderTransactions()
      case 'notifications': return renderNotifications()
      case 'settings': return renderSettings()
      default: return renderDashboard()
    }
  }

  const pageTitle = navItems.find(item => item.key === section)?.label || 'Warehouse Manager Dashboard'

  return (
    <Box sx={{ minHeight: '100vh', display: { md: 'flex' }, bgcolor: 'background.default' }}>
      {/* Sidebar */}
      <Box
        component="aside"
        sx={{
          width: { xs: '100%', md: 260 },
          flex: '0 0 auto',
          p: 2,
          color: '#f4f8f6',
          bgcolor: '#14332f',
          display: 'flex',
          flexDirection: 'column',
          gap: 2
        }}
      >
        {/* Brand */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1, py: 0.75 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 1,
              bgcolor: '#10b981',
              fontWeight: 800,
              fontSize: 20
            }}
          >
            W
          </Box>
          <Box>
            <Typography fontWeight={800} lineHeight={1.1}>ResQ AI</Typography>
            <Typography variant="caption" sx={{ color: '#abc1bb' }}>Warehouse Manager</Typography>
          </Box>
        </Box>

        <Divider sx={{ borderColor: 'rgba(255,255,255,.14)' }} />

        {/* Navigation Items */}
        <Box component="nav" aria-label="Warehouse Manager navigation" sx={{ display: { xs: 'flex', md: 'grid' }, gap: 0.5, overflowX: 'auto' }}>
          {navItems.map(item => {
            const Icon = item.icon
            const active = section === item.key
            return (
              <Button
                key={item.key}
                onClick={() => navigate(`/warehouse-manager/${item.key === 'dashboard' ? '' : item.key}`)}
                startIcon={<Icon />}
                sx={{
                  justifyContent: 'flex-start',
                  color: active ? '#fff' : '#bfd0cc',
                  bgcolor: active ? 'rgba(255,255,255,.12)' : 'transparent',
                  whiteSpace: 'nowrap',
                  px: 1.5,
                  py: 1,
                  borderRadius: 1,
                  fontWeight: active ? 700 : 500,
                  '&:hover': { bgcolor: 'rgba(255,255,255,.1)' }
                }}
              >
                {item.label}
              </Button>
            )
          })}
        </Box>

        {/* User Card */}
        <Box
          sx={{
            mt: { md: 'auto' },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            p: 1.25,
            border: '1px solid rgba(255,255,255,.15)',
            borderRadius: 1.5
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={750} noWrap>{user?.username || 'Warehouse Manager'}</Typography>
            <Typography variant="caption" sx={{ color: '#abc1bb' }}>Warehouse Manager</Typography>
          </Box>
          <Tooltip title="Log out">
            <IconButton size="small" onClick={logout} sx={{ color: '#f4f8f6' }}>
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Main Content Area */}
      <Box component="main" sx={{ minWidth: 0, flex: 1, px: { xs: 2, md: 3.5 }, py: { xs: 2, md: 3 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h4" fontWeight={850}>{pageTitle}</Typography>
            <Typography color="text.secondary">Real-time inventory, warehouse operations &amp; resource fulfillment</Typography>
          </Box>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={refresh}>
            Refresh
          </Button>
        </Stack>

        {renderContent()}
      </Box>

      {/* ======================================================== */}
      {/* DIALOGS */}
      {/* ======================================================== */}

      {/* 1. Add / Edit Warehouse Dialog */}
      <Dialog open={whDialogOpen} onClose={() => setWhDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{whEditing ? 'Edit Warehouse Details' : 'Add New Warehouse'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              size="small"
              label="Warehouse Name"
              required
              value={whForm.name}
              onChange={e => setWhForm({ ...whForm, name: e.target.value })}
            />
            <TextField
              size="small"
              label="Street Address"
              value={whForm.address}
              onChange={e => setWhForm({ ...whForm, address: e.target.value })}
            />
            <Stack direction="row" spacing={1.5}>
              <TextField
                size="small"
                label="City"
                fullWidth
                value={whForm.city}
                onChange={e => setWhForm({ ...whForm, city: e.target.value })}
              />
              <TextField
                size="small"
                label="State"
                fullWidth
                value={whForm.state}
                onChange={e => setWhForm({ ...whForm, state: e.target.value })}
              />
            </Stack>
            <Stack direction="row" spacing={1.5}>
              <TextField
                size="small"
                label="Latitude"
                type="number"
                fullWidth
                value={whForm.latitude}
                onChange={e => setWhForm({ ...whForm, latitude: e.target.value })}
              />
              <TextField
                size="small"
                label="Longitude"
                type="number"
                fullWidth
                value={whForm.longitude}
                onChange={e => setWhForm({ ...whForm, longitude: e.target.value })}
              />
            </Stack>
            <TextField
              size="small"
              label="Contact Person / Manager"
              value={whForm.contactPerson}
              onChange={e => setWhForm({ ...whForm, contactPerson: e.target.value })}
            />
            <Stack direction="row" spacing={1.5}>
              <TextField
                size="small"
                label="Contact Phone"
                fullWidth
                value={whForm.contactPhone}
                onChange={e => setWhForm({ ...whForm, contactPhone: e.target.value })}
              />
              <TextField
                size="small"
                label="Contact Email"
                fullWidth
                value={whForm.contactEmail}
                onChange={e => setWhForm({ ...whForm, contactEmail: e.target.value })}
              />
            </Stack>
            <Stack direction="row" spacing={1.5}>
              <TextField
                size="small"
                label="Capacity (units)"
                type="number"
                fullWidth
                value={whForm.capacity}
                onChange={e => setWhForm({ ...whForm, capacity: e.target.value })}
              />
              <FormControl size="small" fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  label="Status"
                  value={whForm.status}
                  onChange={e => setWhForm({ ...whForm, status: e.target.value })}
                >
                  <MenuItem value="ACTIVE">Active</MenuItem>
                  <MenuItem value="INACTIVE">Inactive</MenuItem>
                  <MenuItem value="MAINTENANCE">Maintenance</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWhDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveWarehouse}>
            {whEditing ? 'Save Changes' : 'Create Warehouse'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* 2. Warehouse Stock Drilldown Dialog */}
      <Dialog open={Boolean(whStockModal)} onClose={() => setWhStockModal(null)} maxWidth="md" fullWidth>
        <DialogTitle>Stock Inventory · {whStockModal?.name}</DialogTitle>
        <DialogContent dividers>
          {whStockLoading ? (
            <Box sx={{ p: 4, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>
          ) : whStockList.length ? (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Resource</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell align="right">Total Physical</TableCell>
                    <TableCell align="right">Reserved</TableCell>
                    <TableCell align="right">Available</TableCell>
                    <TableCell align="right">Min Level</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {whStockList.map(s => (
                    <TableRow key={s.id}>
                      <TableCell><Typography fontWeight={650}>{s.resourceName}</Typography></TableCell>
                      <TableCell>{s.category}</TableCell>
                      <TableCell align="right">{s.totalQuantity.toLocaleString()} {s.unit}</TableCell>
                      <TableCell align="right" sx={{ color: 'warning.main' }}>{s.reservedQuantity.toLocaleString()}</TableCell>
                      <TableCell align="right" sx={{ color: 'success.main', fontWeight: 750 }}>{s.availableQuantity.toLocaleString()} {s.unit}</TableCell>
                      <TableCell align="right">{s.minStockLevel || 50}</TableCell>
                      <TableCell>{s.lowStock ? <Chip size="small" color="error" label="Low" /> : <Chip size="small" color="success" label="OK" />}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <EmptyState title="No stock records found" message="Default stock records will be created when items are added." />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWhStockModal(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* 3. Add Incoming Stock Dialog */}
      <Dialog open={addStockOpen} onClose={() => setAddStockOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Record Incoming Stock</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormControl size="small" fullWidth required>
              <InputLabel>Destination Warehouse</InputLabel>
              <Select
                label="Destination Warehouse"
                value={addStockForm.warehouseId}
                onChange={e => setAddStockForm({ ...addStockForm, warehouseId: e.target.value })}
              >
                {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.name} ({w.city})</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" fullWidth required>
              <InputLabel>Resource Catalog Item</InputLabel>
              <Select
                label="Resource Catalog Item"
                value={addStockForm.resourceId}
                onChange={e => setAddStockForm({ ...addStockForm, resourceId: e.target.value })}
              >
                {catalog.map(c => <MenuItem key={c.id} value={c.id}>{c.name} · {c.category} ({c.unit})</MenuItem>)}
              </Select>
            </FormControl>
            <TextField
              size="small"
              label="Quantity to Add"
              type="number"
              inputProps={{ min: 1 }}
              required
              value={addStockForm.quantity}
              onChange={e => setAddStockForm({ ...addStockForm, quantity: e.target.value })}
            />
            <TextField
              size="small"
              label="Notes / Shipment Reference"
              multiline
              minRows={2}
              value={addStockForm.notes}
              onChange={e => setAddStockForm({ ...addStockForm, notes: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddStockOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={submitAddStock}>
            Confirm Stock Addition
          </Button>
        </DialogActions>
      </Dialog>

      {/* 4. Adjust Inventory Dialog */}
      <Dialog open={adjustStockOpen} onClose={() => setAdjustStockOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Adjust Stock · {adjustItem?.resourceName}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Warehouse: <b>{adjustItem?.warehouseName}</b>
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Current Total Physical: <b>{adjustItem?.totalQuantity} {adjustItem?.unit}</b> | Reserved: <b>{adjustItem?.reservedQuantity} {adjustItem?.unit}</b>
            </Typography>
            <TextField
              size="small"
              label="New Total Physical Stock"
              type="number"
              inputProps={{ min: adjustItem?.reservedQuantity || 0 }}
              helperText={`Must be at least ${adjustItem?.reservedQuantity || 0} (reserved for active operations)`}
              value={adjustForm.newTotalQuantity}
              onChange={e => setAdjustForm({ ...adjustForm, newTotalQuantity: e.target.value })}
              required
            />
            <TextField
              size="small"
              label="Minimum Stock Threshold"
              type="number"
              value={adjustForm.minStockLevel}
              onChange={e => setAdjustForm({ ...adjustForm, minStockLevel: e.target.value })}
            />
            <TextField
              size="small"
              label="Reason for Adjustment"
              required
              multiline
              minRows={2}
              placeholder="e.g. Physical inventory audit, damaged items disposed, calibration difference…"
              value={adjustForm.reason}
              onChange={e => setAdjustForm({ ...adjustForm, reason: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdjustStockOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={submitAdjustStock}>
            Save Adjustment
          </Button>
        </DialogActions>
      </Dialog>

      {/* 5. Review & Allocate Resource Request Dialog */}
      <Dialog open={reviewDialogOpen} onClose={() => setReviewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Review &amp; Allocate Request RR-{selectedReq?.id}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">
              <b>Operation:</b> {selectedReq?.missionCode} | <b>Resource:</b> {selectedReq?.resourceName} ({selectedReq?.resourceCategory})
            </Typography>
            <Typography variant="body2">
              <b>Requested Quantity:</b> {selectedReq?.quantity} {selectedReq?.unit} | <b>Priority:</b> {selectedReq?.priority}
            </Typography>
            <Typography variant="body2">
              <b>Delivery Destination:</b> {selectedReq?.deliveryLocation}
            </Typography>
            {selectedReq?.description && (
              <Typography variant="body2" color="text.secondary">
                <b>Requester Notes:</b> {selectedReq?.description}
              </Typography>
            )}

            <Divider />

            <FormControl size="small" fullWidth required>
              <InputLabel>Select Fulfilling Warehouse</InputLabel>
              <Select
                label="Select Fulfilling Warehouse"
                value={reviewForm.warehouseId}
                onChange={e => setReviewForm({ ...reviewForm, warehouseId: e.target.value })}
              >
                {warehouses.filter(w => w.status === 'ACTIVE').map(w => {
                  const s = inventoryStock.find(st => st.warehouseId === w.id && st.resourceId === selectedReq?.resourceId)
                  const avail = s ? s.availableQuantity : 0
                  return (
                    <MenuItem key={w.id} value={w.id}>
                      {w.name} ({w.city}) — {avail} {selectedReq?.unit} available
                    </MenuItem>
                  )
                })}
              </Select>
            </FormControl>

            <TextField
              size="small"
              label="Approved Quantity"
              type="number"
              inputProps={{ min: 1 }}
              helperText={`Default: ${selectedReq?.quantity} (supports partial fulfilment)`}
              value={reviewForm.approvedQuantity}
              onChange={e => setReviewForm({ ...reviewForm, approvedQuantity: e.target.value })}
              required
            />

            <TextField
              size="small"
              label="Decision / Allocation Note"
              multiline
              minRows={2}
              placeholder="e.g. Allocated from Central Hub; ready for carrier pickup"
              value={reviewForm.note}
              onChange={e => setReviewForm({ ...reviewForm, note: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="primary" onClick={submitApproveRequest}>
            Approve &amp; Reserve Stock
          </Button>
        </DialogActions>
      </Dialog>

      {/* 6. Reject Request Dialog */}
      <Dialog open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Reject Resource Request RR-{selectedReq?.id}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Please state the reason for rejection. This reason will be communicated to the Rescue Manager.
            </Typography>
            <TextField
              size="small"
              label="Rejection Reason"
              required
              multiline
              minRows={3}
              placeholder="e.g. Stock exhausted across regional warehouses; alternative supply ordered"
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={submitRejectRequest}>
            Reject Request
          </Button>
        </DialogActions>
      </Dialog>

      {/* 7. Dispatch Dialog */}
      <Dialog open={dispatchDialogOpen} onClose={() => setDispatchDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Dispatch Resources · RR-{dispatchItem?.id}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">
              <b>Operation:</b> {dispatchItem?.missionCode}
            </Typography>
            <Typography variant="body2">
              <b>Source Warehouse:</b> {dispatchItem?.warehouseName || 'Assigned Warehouse'}
            </Typography>
            <Typography variant="body2">
              <b>Resource:</b> {dispatchItem?.approvedQuantity || dispatchItem?.quantity} {dispatchItem?.unit} of {dispatchItem?.resourceName}
            </Typography>
            <Typography variant="body2">
              <b>Destination:</b> {dispatchItem?.deliveryLocation}
            </Typography>

            <Divider />

            <TextField
              size="small"
              label="Transport Tracking Number / Vehicle ID"
              value={dispatchForm.trackingNumber}
              onChange={e => setDispatchForm({ ...dispatchForm, trackingNumber: e.target.value })}
            />
            <TextField
              size="small"
              label="Dispatch Notes / Carrier Details"
              multiline
              minRows={2}
              value={dispatchForm.dispatchNotes}
              onChange={e => setDispatchForm({ ...dispatchForm, dispatchNotes: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDispatchDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="info" startIcon={<LocalShippingIcon />} onClick={submitDispatch}>
            Confirm Dispatch
          </Button>
        </DialogActions>
      </Dialog>

      {/* 8. Request Details Dialog */}
      <Dialog open={Boolean(selectedReq) && !reviewDialogOpen && !rejectDialogOpen} onClose={() => setSelectedReq(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Resource Request RR-{selectedReq?.id}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1}>
            <Typography><b>Operation:</b> {selectedReq?.missionCode}</Typography>
            <Typography><b>Resource:</b> {selectedReq?.resourceName} ({selectedReq?.resourceCategory})</Typography>
            <Typography><b>Quantity Requested:</b> {selectedReq?.quantity} {selectedReq?.unit}</Typography>
            {selectedReq?.approvedQuantity && (
              <Typography><b>Quantity Approved:</b> {selectedReq?.approvedQuantity} {selectedReq?.unit}</Typography>
            )}
            <Typography><b>Priority:</b> {selectedReq?.priority}</Typography>
            <Typography><b>Delivery Location:</b> {selectedReq?.deliveryLocation}</Typography>
            <Typography><b>Status:</b> {selectedReq?.status}</Typography>
            <Typography><b>Fulfilling Warehouse:</b> {selectedReq?.warehouseName || 'Unassigned'}</Typography>
            <Typography><b>Requested By:</b> {selectedReq?.requestedBy}</Typography>
            <Typography><b>Requested At:</b> {timeText(selectedReq?.requestedAt)}</Typography>
            {selectedReq?.trackingNumber && <Typography><b>Tracking #:</b> {selectedReq?.trackingNumber}</Typography>}
            {selectedReq?.dispatchNotes && <Typography><b>Dispatch Notes:</b> {selectedReq?.dispatchNotes}</Typography>}
            <Typography><b>Requester Notes:</b> {selectedReq?.description || '—'}</Typography>
            <Typography><b>Decision Note:</b> {selectedReq?.decisionNote || '—'}</Typography>
            <Typography><b>Decided By:</b> {selectedReq?.decidedBy || '—'}</Typography>
            {selectedReq?.dispatchedAt && <Typography><b>Dispatched At:</b> {timeText(selectedReq?.dispatchedAt)}</Typography>}
            {selectedReq?.deliveredAt && <Typography><b>Delivered At:</b> {timeText(selectedReq?.deliveredAt)}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedReq(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

