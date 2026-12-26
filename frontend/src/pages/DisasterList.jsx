import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { disasterApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import FileUploadDropzone from '../components/FileUploadDropzone'
import { TableSkeleton } from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import toast from 'react-hot-toast'
import {
  Box, Card, CardContent, Typography, Chip, TextField, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, InputAdornment, FormControl, Select,
  MenuItem, Grid, TablePagination, Button, ToggleButton, ToggleButtonGroup, Tooltip,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions, InputLabel,
  CircularProgress, Alert, useTheme
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import AddIcon from '@mui/icons-material/Add'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import VisibilityIcon from '@mui/icons-material/Visibility'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import CloseIcon from '@mui/icons-material/Close'
import { DISASTER_TYPES, STATUSES, statusLabel } from '../constants/disaster'

const safeDate = (value) => {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString()
}

const safeTime = (value) => {
  if (!value) return ''
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const SortableHeader = ({ label, field, sortBy, sortDir, onSort }) => (
  <TableCell
    component="th"
    scope="col"
    aria-sort={sortBy === field ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
    sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
    tabIndex={0}
    role="button"
    aria-label={`Sort by ${label}`}
    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSort(field) } }}
    onClick={() => onSort(field)}
  >
    {label} {sortBy === field && (sortDir === 'asc' ? '↑' : '↓')}
  </TableCell>
)

const SORT_FIELDS = [
  { value: 'date', label: 'Reported At' },
  { value: 'disasterType', label: 'Type' },
  { value: 'status', label: 'Status' },
  { value: 'location', label: 'Location' },
]

const emptyForm = {
  disasterType: '',
  location: '',
  address: '',
  latitude: '19.0760',
  longitude: '72.8777',
  description: '',
  status: 'PENDING',
}

export default function DisasterList() {
  const navigate = useNavigate()
  const theme = useTheme()
  const { user } = useAuth()
  const legacyUser = user?.role === 'USER'

  const [data, setData] = useState({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 })
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState(legacyUser ? 'mine' : 'all')

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filters, setFilters] = useState({ type: '', status: '', source: '' })
  const [sortBy, setSortBy] = useState('date')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)

  // Dialog State for Create / Edit
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [originalDisaster, setOriginalDisaster] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [attachments, setAttachments] = useState([])
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)

  // Delete Confirmation State
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletingDisaster, setDeletingDisaster] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const firstRun = useRef(true)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(0)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        search: debouncedSearch || undefined,
        type: filters.type || undefined,
        status: filters.status || undefined,
        source: viewMode === 'all' ? (filters.source || undefined) : undefined,
        page,
        size,
        sortBy,
        sortDir,
      }
      const res = viewMode === 'all' && !legacyUser
        ? await disasterApi.getAll(params)
        : await disasterApi.getMy(params)
      setData(res.data)
    } catch {
      toast.error('Failed to load disasters')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, filters, viewMode, page, size, sortBy, sortDir, legacyUser])

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
    }
    load()
  }, [load])

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortDir('asc')
    }
    setPage(0)
  }

  const clearFilters = () => {
    setFilters({ type: '', status: '', source: '' })
    setSearch('')
    setDebouncedSearch('')
    setSortBy('date')
    setSortDir('desc')
    setPage(0)
  }

  const activeFilters = Object.values(filters).filter(Boolean).length + (debouncedSearch ? 1 : 0)

  // Form handling
  const handleOpenCreate = () => {
    setEditingId(null)
    setOriginalDisaster(null)
    setForm(emptyForm)
    setAttachments([])
    setFormErrors({})
    setFormOpen(true)
  }

  const handleOpenEdit = (d) => {
    setEditingId(d.id)
    setOriginalDisaster(d)
    setForm({
      disasterType: d.disasterType || '',
      location: d.location || '',
      address: d.address || d.location || '',
      latitude: d.latitude != null ? String(d.latitude) : '19.0760',
      longitude: d.longitude != null ? String(d.longitude) : '72.8777',
      description: d.description || '',
      status: d.status || 'PENDING',
    })
    setAttachments(d.attachments || [])
    setFormErrors({})
    setFormOpen(true)
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    setFormErrors(prev => ({ ...prev, [name]: '' }))
  }

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm(prev => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }))
        toast.success('GPS coordinates captured')
        setLocating(false)
      },
      () => {
        toast.error('Could not access current location. Check browser location permissions.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const validateForm = () => {
    const next = {}
    if (!form.disasterType) next.disasterType = 'Disaster type is required'
    if (!form.location.trim()) next.location = 'Disaster location is required'
    if (!form.description.trim()) next.description = 'Description is required'
    else if (form.description.trim().length < 10) next.description = 'Description must be at least 10 characters'

    const lat = parseFloat(form.latitude)
    const lng = parseFloat(form.longitude)
    if (form.latitude === '' || isNaN(lat) || lat < -90 || lat > 90) {
      next.latitude = 'Valid latitude is required (-90 to 90)'
    }
    if (form.longitude === '' || isNaN(lng) || lng < -180 || lng > 180) {
      next.longitude = 'Valid longitude is required (-180 to 180)'
    }

    setFormErrors(next)
    return Object.keys(next).length === 0
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) {
      toast.error('Please fix the highlighted fields')
      return
    }

    setSaving(true)
    try {
      // Core disaster information schema only: no reporter, priority, or severity
      const payload = {
        disasterType: form.disasterType,
        location: form.location.trim(),
        address: form.address.trim() || form.location.trim(),
        latitude: parseFloat(form.latitude) || 19.0760,
        longitude: parseFloat(form.longitude) || 72.8777,
        description: form.description.trim(),
        attachments: attachments.map(({ id, ...rest }) => rest),
      }

      if (editingId) {
        await disasterApi.update(editingId, payload)
        if (form.status && originalDisaster && form.status !== originalDisaster.status) {
          try {
            await disasterApi.updateStatus(editingId, {
              status: form.status,
              comment: 'Status updated from disaster management console'
            })
          } catch (statusErr) {
            console.warn('Status transition note:', statusErr)
          }
        }
        toast.success('Disaster report updated successfully')
      } else {
        await disasterApi.create(payload)
        toast.success('Disaster report created successfully')
      }

      setFormOpen(false)
      load()
    } catch (err) {
      const data = err.response?.data
      const msg = typeof data === 'object' && data !== null
        ? Object.values(data).filter(Boolean).join('. ')
        : (err.message || 'Operation failed')
      toast.error(msg || 'Failed to save disaster report')
    } finally {
      setSaving(false)
    }
  }

  // Delete confirmation
  const handleOpenDelete = (d) => {
    setDeletingDisaster(d)
    setDeleteOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deletingDisaster) return
    setDeleting(true)
    try {
      await disasterApi.delete(deletingDisaster.id)
      toast.success('Disaster report deleted successfully')
      setDeleteOpen(false)
      setDeletingDisaster(null)
      load()
    } catch (err) {
      const data = err.response?.data
      const msg = typeof data === 'object' && data !== null
        ? Object.values(data).filter(Boolean).join('. ')
        : 'Failed to delete disaster report'
      toast.error(msg)
    } finally {
      setDeleting(false)
    }
  }

  if (loading && data.content.length === 0) return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box sx={{ flex: 1, p: { xs: 2, md: 3 }, backgroundColor: 'background.default', minHeight: '100vh' }}><TableSkeleton /></Box>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 3 }, backgroundColor: 'background.default', minHeight: '100vh' }}>
        <PageHeader
          title="Disaster Reports"
          subtitle="Search, filter, sort and manage disaster reports across the command center."
          actions={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/report')}>
              Report Disaster
            </Button>
          }
        />

        {!legacyUser && (
          <ToggleButtonGroup
            exclusive size="small" value={viewMode}
            onChange={(_, v) => { if (v) { setViewMode(v); setPage(0) } }}
            sx={{ mb: 2 }}
          >
            <ToggleButton value="all">All Reports</ToggleButton>
            <ToggleButton value="mine">My Reports</ToggleButton>
          </ToggleButtonGroup>
        )}

        <Card>
          <CardContent>
            {/* Filter and Search Toolbar */}
            <Grid container spacing={1.5} sx={{ mb: 2 }}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <TextField
                  size="small" fullWidth placeholder="Search type, location, description, ID..."
                  aria-label="Search disasters"
                  value={search} onChange={e => setSearch(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>,
                    }
                  }}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 3, md: 2.5 }}>
                <FormControl fullWidth size="small">
                  <Select displayEmpty value={filters.type} onChange={e => { setFilters({ ...filters, type: e.target.value }); setPage(0) }}>
                    <MenuItem value="">All Types</MenuItem>
                    {DISASTER_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 6, sm: 3, md: 2.5 }}>
                <FormControl fullWidth size="small">
                  <Select displayEmpty value={filters.status} onChange={e => { setFilters({ ...filters, status: e.target.value }); setPage(0) }}>
                    <MenuItem value="">All Statuses</MenuItem>
                    {STATUSES.map(s => <MenuItem key={s} value={s}>{statusLabel[s]}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              {viewMode === 'all' && !legacyUser && (
                <Grid size={{ xs: 6, sm: 3, md: 1.5 }}>
                  <FormControl fullWidth size="small">
                    <Select displayEmpty value={filters.source} onChange={e => { setFilters({ ...filters, source: e.target.value }); setPage(0) }}>
                      <MenuItem value="">All Sources</MenuItem>
                      <MenuItem value="PUBLIC">Public Citizen</MenuItem>
                      <MenuItem value="SYSTEM">System / Admin</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              )}
              <Grid size={{ xs: 12, sm: 5, md: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: '100%' }}>
                  <FormControl size="small" fullWidth>
                    <Select value={sortBy} onChange={e => { setSortBy(e.target.value); setPage(0) }}>
                      {SORT_FIELDS.map(f => <MenuItem key={f.value} value={f.value}>{f.label}</MenuItem>)}
                    </Select>
                  </FormControl>
                  <IconButton size="small" onClick={() => { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); setPage(0) }}>
                    {sortDir === 'asc' ? <ArrowUpwardIcon /> : <ArrowDownwardIcon />}
                  </IconButton>
                </Box>
              </Grid>
            </Grid>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {data.totalElements} report{data.totalElements !== 1 ? 's' : ''}
                {activeFilters > 0 && ` · ${activeFilters} active filter${activeFilters > 1 ? 's' : ''}`}
              </Typography>
              {activeFilters > 0 && (
                <Button size="small" color="inherit" onClick={clearFilters}>Clear filters</Button>
              )}
            </Box>

            {/* Disaster Reports Table */}
            <TableContainer component={Paper} variant="outlined" sx={{ boxShadow: 'none' }}>
              <Table 
                size="small"
                sx={{
                  tableLayout: 'fixed',
                  width: '100%',
                  '& th:nth-of-type(1), & td:nth-of-type(1)': { width: '14.2857%' },
                  '& th:nth-of-type(2), & td:nth-of-type(2)': { width: '12.5%' },
                  '& th:nth-of-type(3), & td:nth-of-type(3)': {
                    width: '41.0714%',
                    whiteSpace: 'normal',
                    overflowWrap: 'anywhere',
                  },
                  '& th:nth-of-type(4), & td:nth-of-type(4)': { width: '10.7143%' },
                  '& th:nth-of-type(5), & td:nth-of-type(5)': { width: '10.7143%' },
                  '& th:nth-of-type(6), & td:nth-of-type(6)': { width: '10.7143%' },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Incident ID</TableCell>
                    <SortableHeader label="Disaster Type" field="disasterType" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                    <SortableHeader label="Location" field="location" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                    <SortableHeader label="Reported At" field="date" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                    <SortableHeader label="Status" field="status" sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.content.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} sx={{ py: 4 }}>
                        <EmptyState
                          title="No disasters found"
                          message="No disasters match your current search and filters."
                          actionLabel="Clear filters"
                          onAction={clearFilters}
                        />
                      </TableCell>
                    </TableRow>
                  ) : data.content.map(d => (
                    <TableRow key={d.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/disasters/${d.id}`)}>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600, color: 'primary.main' }}>
                          {d.reportId || `INC-${d.id}`}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={d.disasterType} size="small" sx={{ fontWeight: 600, fontSize: '0.75rem' }} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{d.location}</Typography>
                        {d.address && d.address !== d.location && (
                          <Typography variant="caption" color="text.secondary" display="block">{d.address}</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{safeDate(d.date)}</Typography>
                        {d.date && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {safeTime(d.date)}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={d.status} />
                      </TableCell>
                      <TableCell align="right" onClick={e => e.stopPropagation()}>
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                          <Tooltip title="View details">
                            <IconButton size="small" aria-label={`View details for ${d.disasterType}`} onClick={() => navigate(`/disasters/${d.id}`)}>
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit report">
                            <IconButton size="small" color="primary" aria-label={`Edit ${d.disasterType}`} onClick={() => handleOpenEdit(d)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete report">
                            <IconButton size="small" color="error" aria-label={`Delete ${d.disasterType}`} onClick={() => handleOpenDelete(d)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={data.totalElements}
              page={data.page}
              rowsPerPage={data.size}
              rowsPerPageOptions={[5, 10, 25, 50]}
              onPageChange={(_, p) => setPage(p)}
              onRowsPerPageChange={(e) => { setSize(parseInt(e.target.value, 10)); setPage(0) }}
              sx={{ '.MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows': { fontSize: '0.8rem' } }}
            />
          </CardContent>
        </Card>

        {/* Create / Edit Disaster Report Dialog */}
        <Dialog open={formOpen} onClose={() => !saving && setFormOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h6" component="span" fontWeight={700}>
                {editingId ? `Edit Disaster Report (${originalDisaster?.reportId || 'INC-' + editingId})` : 'Create Disaster Report'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {editingId ? 'Update incident details in the central operations registry.' : 'Submit a new disaster incident to the emergency command center.'}
              </Typography>
            </Box>
            <IconButton size="small" onClick={() => setFormOpen(false)} disabled={saving}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <Box component="form" onSubmit={handleFormSubmit} noValidate>
            <DialogContent dividers>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth size="small" required error={!!formErrors.disasterType}>
                    <InputLabel id="admin-disaster-type-label">Disaster Type</InputLabel>
                    <Select
                      labelId="admin-disaster-type-label"
                      label="Disaster Type"
                      name="disasterType"
                      value={form.disasterType}
                      onChange={handleFormChange}
                    >
                      <MenuItem value="">Select type</MenuItem>
                      {DISASTER_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                    </Select>
                    {formErrors.disasterType && (
                      <Typography variant="caption" color="error" sx={{ ml: 1.5, mt: 0.5 }}>
                        {formErrors.disasterType}
                      </Typography>
                    )}
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  {editingId ? (
                    <FormControl fullWidth size="small">
                      <InputLabel id="admin-disaster-status-label">Status</InputLabel>
                      <Select
                        labelId="admin-disaster-status-label"
                        label="Status"
                        name="status"
                        value={form.status}
                        onChange={handleFormChange}
                      >
                        {STATUSES.map(s => <MenuItem key={s} value={s}>{statusLabel[s]}</MenuItem>)}
                      </Select>
                    </FormControl>
                  ) : (
                    <TextField
                      fullWidth size="small" label="Initial Status"
                      value="PENDING" disabled
                      helperText="New disaster reports are initialized in PENDING state."
                    />
                  )}
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth size="small" label="Disaster Location" name="location" required
                    placeholder="e.g. Mumbai, Maharashtra"
                    value={form.location} onChange={handleFormChange}
                    error={!!formErrors.location} helperText={formErrors.location || 'City, district or general region'}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth size="small" label="Address / Area Details" name="address"
                    placeholder="Street, sector, landmark (optional)"
                    value={form.address} onChange={handleFormChange}
                    helperText="Specific address or local landmark"
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth size="small" label="Description" name="description" required multiline rows={3}
                    placeholder="Describe the disaster situation, affected zones, hazards..."
                    value={form.description} onChange={handleFormChange}
                    error={!!formErrors.description} helperText={formErrors.description || 'Minimum 10 characters'}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth size="small" label="Latitude" name="latitude" type="number"
                    value={form.latitude} onChange={handleFormChange}
                    error={!!formErrors.latitude} helperText={formErrors.latitude || 'e.g. 19.0760'}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start"><LocationOnIcon fontSize="small" /></InputAdornment>
                        ),
                        inputProps: { step: 'any', min: -90, max: 90 }
                      }
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth size="small" label="Longitude" name="longitude" type="number"
                    value={form.longitude} onChange={handleFormChange}
                    error={!!formErrors.longitude} helperText={formErrors.longitude || 'e.g. 72.8777'}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start"><LocationOnIcon fontSize="small" /></InputAdornment>
                        ),
                        inputProps: { step: 'any', min: -180, max: 180 }
                      }
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Button
                    size="small" variant="outlined" color="primary"
                    startIcon={locating ? <CircularProgress size={16} color="inherit" /> : <MyLocationIcon />}
                    onClick={handleDetectLocation} disabled={locating}
                  >
                    {locating ? 'Detecting GPS location...' : 'Use Current Device GPS'}
                  </Button>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Paper variant="outlined" sx={{ p: 2, backgroundColor: theme.palette.action.hover }}>
                    <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                      Evidence & Documentation (Optional)
                    </Typography>
                    <FileUploadDropzone value={attachments} onChange={setAttachments} maxFiles={5} maxSizeMB={5} />
                  </Paper>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2 }}>
              <Button onClick={() => setFormOpen(false)} disabled={saving} color="inherit">
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={saving} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}>
                {saving ? 'Saving...' : (editingId ? 'Save Changes' : 'Submit Disaster Report')}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteOpen} onClose={() => !deleting && setDeleteOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>Confirm Delete</DialogTitle>
          <DialogContent>
            <Alert severity="warning" sx={{ mb: 2 }}>
              Are you sure you want to delete this disaster report?
            </Alert>
            <Typography variant="body2">
              <strong>Incident:</strong> {deletingDisaster?.reportId || (deletingDisaster?.id ? `INC-${deletingDisaster.id}` : '')}
            </Typography>
            <Typography variant="body2">
              <strong>Type:</strong> {deletingDisaster?.disasterType}
            </Typography>
            <Typography variant="body2">
              <strong>Location:</strong> {deletingDisaster?.location}
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setDeleteOpen(false)} disabled={deleting} color="inherit">
              Cancel
            </Button>
            <Button onClick={handleConfirmDelete} variant="contained" color="error" disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete Incident'}
            </Button>
          </DialogActions>
        </Dialog>

        <Footer />
      </Box>
    </Box>
  )
}
