import React, { useState, useEffect, useMemo } from 'react'
import Sidebar from '../components/Sidebar'
import MapView from '../components/MapView'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import SectionCard from '../components/SectionCard'
import { StatsSkeleton, TableSkeleton } from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import { shelterApi, shelterOperationsApi } from '../services/api'
import toast from 'react-hot-toast'
import {
  Box, Typography, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, IconButton, Paper, Tooltip, TablePagination, Stack, LinearProgress
} from '@mui/material'
import HomeIcon from '@mui/icons-material/Home'
import GroupsIcon from '@mui/icons-material/Groups'
import PersonIcon from '@mui/icons-material/Person'
import PercentIcon from '@mui/icons-material/Percent'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import VisibilityIcon from '@mui/icons-material/Visibility'
import SearchIcon from '@mui/icons-material/Search'
import ClearIcon from '@mui/icons-material/Clear'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import PhoneIcon from '@mui/icons-material/Phone'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import WaterDropIcon from '@mui/icons-material/WaterDrop'
import BoltIcon from '@mui/icons-material/Bolt'
import MedicalServicesIcon from '@mui/icons-material/MedicalServices'
import WifiIcon from '@mui/icons-material/Wifi'
import WifiOffIcon from '@mui/icons-material/WifiOff'
import WcIcon from '@mui/icons-material/Wc'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import TrendingDownIcon from '@mui/icons-material/TrendingDown'
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat'

const emptyForm = {
  name: '',
  capacity: 0,
  occupancy: 0,
  foodAvailable: true,
  waterAvailable: true,
  medicalKits: 10,
  powerAvailable: true,
  contact: '',
  latitude: 20.5937,
  longitude: 78.9629,
  address: ''
}

const STATUS_META = {
  READY: { label: 'Ready', color: 'success' },
  BUSY: { label: 'Busy', color: 'warning' },
  NEAR_CAPACITY: { label: 'Near Capacity', color: 'warning' },
  FULL: { label: 'Full', color: 'error' }
}

const FOOD_META = {
  SUFFICIENT: { label: 'Sufficient', color: 'success' },
  LOW: { label: 'Low', color: 'warning' },
  CRITICAL: { label: 'Critical', color: 'error' }
}

const WATER_META = {
  OK: { label: 'OK', color: 'success' },
  LOW: { label: 'Low', color: 'warning' },
  CRITICAL: { label: 'Critical', color: 'error' }
}

const POWER_META = {
  AVAILABLE: { label: 'Available', color: 'success' },
  BACKUP_MODE: { label: 'Backup Mode', color: 'warning' },
  POWER_FAILURE: { label: 'Power Failure', color: 'error' }
}

const COMM_META = {
  ONLINE: { label: 'Online', color: 'success' },
  DEGRADED: { label: 'Degraded', color: 'warning' },
  OFFLINE: { label: 'Offline', color: 'error' }
}

export default function ShelterManagement() {
  const [shelters, setShelters] = useState([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('ALL')
  const [occupancyStatusFilter, setOccupancyStatusFilter] = useState('ALL')
  const [foodFilter, setFoodFilter] = useState('ALL')
  const [waterFilter, setWaterFilter] = useState('ALL')
  const [powerFilter, setPowerFilter] = useState('ALL')

  // Map & Selected Item
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629])
  const [mapZoom, setMapZoom] = useState(5)
  const [selectedShelter, setSelectedShelter] = useState(null)
  const [operationsOpen, setOperationsOpen] = useState(false)

  // Form Modal (Add / Edit)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  // Pagination
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  useEffect(() => {
    loadShelters()
  }, [])

  const loadShelters = async () => {
    setLoading(true)
    try {
      // Prefer the richer operations dashboard payload which has full operational fields
      const [opsRes, listRes] = await Promise.allSettled([
        shelterOperationsApi.getDashboard(),
        shelterApi.getAll()
      ])

      let combinedShelters = []

      if (opsRes.status === 'fulfilled' && opsRes.value?.data?.shelters?.length > 0) {
        combinedShelters = opsRes.value.data.shelters
      } else if (listRes.status === 'fulfilled' && Array.isArray(listRes.value?.data)) {
        combinedShelters = listRes.value.data
      }

      setShelters(combinedShelters)
    } catch {
      toast.error('Failed to load shelter data')
    } finally {
      setLoading(false)
    }
  }

  // Extract cities
  const citiesList = useMemo(() => {
    const set = new Set()
    shelters.forEach(s => {
      if (s.address) {
        const parts = s.address.split(',').map(p => p.trim())
        if (parts.length > 1) {
          set.add(parts[parts.length - 2] || parts[parts.length - 1])
        } else if (parts[0]) {
          set.add(parts[0])
        }
      }
    })
    return Array.from(set).sort()
  }, [shelters])

  // Filtered shelters
  const filteredShelters = useMemo(() => {
    const q = search.trim().toLowerCase()
    return shelters.filter(s => {
      if (q && !`${s.name} ${s.address} ${s.contact}`.toLowerCase().includes(q)) {
        return false
      }
      if (cityFilter !== 'ALL' && (!s.address || !s.address.toLowerCase().includes(cityFilter.toLowerCase()))) {
        return false
      }

      const occRate = s.occupancyPercent != null
        ? s.occupancyPercent
        : s.capacity > 0 ? (s.occupancy / s.capacity) * 100 : 0

      if (occupancyStatusFilter === 'AVAILABLE' && occRate >= 60) return false
      if (occupancyStatusFilter === 'BUSY' && (occRate < 60 || occRate > 85)) return false
      if (occupancyStatusFilter === 'FULL' && occRate <= 85) return false

      if (foodFilter !== 'ALL') {
        const fs = s.foodStatus || (s.foodAvailable ? 'SUFFICIENT' : 'CRITICAL')
        if (fs !== foodFilter) return false
      }

      if (waterFilter !== 'ALL') {
        const ws = s.waterStatus || (s.waterAvailable ? 'OK' : 'CRITICAL')
        if (ws !== waterFilter) return false
      }

      if (powerFilter !== 'ALL') {
        const ps = s.powerStatus || (s.powerAvailable ? 'AVAILABLE' : 'POWER_FAILURE')
        if (ps !== powerFilter) return false
      }

      return true
    })
  }, [shelters, search, cityFilter, occupancyStatusFilter, foodFilter, waterFilter, powerFilter])

  const paginatedShelters = useMemo(() => {
    return filteredShelters.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
  }, [filteredShelters, page, rowsPerPage])

  const handleResetFilters = () => {
    setSearch('')
    setCityFilter('ALL')
    setOccupancyStatusFilter('ALL')
    setFoodFilter('ALL')
    setWaterFilter('ALL')
    setPowerFilter('ALL')
    setPage(0)
  }

  const handleRowClick = (shelter) => {
    setSelectedShelter(shelter)
    setOperationsOpen(true)
  }

  const handleLocateOnMap = (shelter) => {
    if (shelter.latitude && shelter.longitude) {
      setMapCenter([shelter.latitude, shelter.longitude])
      setMapZoom(13)
      setSelectedShelter(shelter)
      window.scrollTo({ top: 120, behavior: 'smooth' })
      toast.success(`Located ${shelter.name} on map`)
    } else {
      toast.error('Coordinates not available for this shelter')
    }
  }

  const handleEdit = (s) => {
    setForm({
      name: s.name || '',
      capacity: s.capacity ?? 0,
      occupancy: s.occupancy ?? 0,
      foodAvailable: s.foodAvailable ?? true,
      waterAvailable: s.waterAvailable ?? true,
      medicalKits: s.medicalKits ?? (s.totalMedicalKits || 10),
      powerAvailable: s.powerAvailable ?? true,
      contact: s.contact || '',
      latitude: s.latitude || 20.5937,
      longitude: s.longitude || 78.9629,
      address: s.address || ''
    })
    setEditingId(s.id)
    setDialogOpen(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this shelter?')) return
    try {
      await shelterApi.delete(id)
      toast.success('Shelter deleted successfully')
      loadShelters()
    } catch {
      toast.error('Failed to delete shelter')
    }
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingId) {
        await shelterApi.update(editingId, form)
        toast.success('Shelter updated successfully')
      } else {
        await shelterApi.create(form)
        toast.success('Shelter added successfully')
      }
      setDialogOpen(false)
      setEditingId(null)
      setForm(emptyForm)
      loadShelters()
    } catch {
      toast.error('Operation failed')
    }
  }

  // Geospatial map pins
  const locations = useMemo(() => {
    return shelters.map(s => {
      const occPct = s.occupancyPercent != null
        ? s.occupancyPercent
        : s.capacity > 0 ? (s.occupancy / s.capacity) * 100 : 0
      const markerColor = occPct > 85 ? 'red' : occPct > 50 ? 'orange' : 'green'

      return {
        entityType: 'SHELTER',
        entityId: s.id,
        name: s.name,
        latitude: s.latitude,
        longitude: s.longitude,
        status: `Occupancy: ${s.occupancy}/${s.capacity} (${Math.round(occPct)}%)`,
        markerColor
      }
    })
  }, [shelters])

  // Summary Stat cards
  const totalCapacity = useMemo(() => shelters.reduce((sum, s) => sum + (s.capacity || 0), 0), [shelters])
  const totalOccupancy = useMemo(() => shelters.reduce((sum, s) => sum + (s.occupancy || 0), 0), [shelters])
  const overallOccupancyPercent = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0

  const summaryCards = [
    {
      icon: <HomeIcon />,
      value: shelters.length,
      label: 'Total Shelters',
      color: 'primary.main'
    },
    {
      icon: <GroupsIcon />,
      value: totalCapacity,
      label: 'Total Capacity',
      color: 'info.main'
    },
    {
      icon: <PersonIcon />,
      value: totalOccupancy,
      label: 'Current Occupancy',
      color: 'warning.main'
    },
    {
      icon: <PercentIcon />,
      value: `${overallOccupancyPercent}%`,
      label: 'Occupancy Rate',
      color: overallOccupancyPercent > 80 ? 'error.main' : overallOccupancyPercent > 50 ? 'warning.main' : 'success.main'
    }
  ]

  if (loading) {
    return (
      <Box sx={{ display: 'flex' }}>
        <Sidebar />
        <Box sx={{ flex: 1, p: { xs: 1.5, md: 2.25 }, backgroundColor: 'background.default', minHeight: '100vh' }}>
          <StatsSkeleton />
          <Box sx={{ mt: 2 }}><TableSkeleton /></Box>
        </Box>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box component="main" sx={{ flex: 1, p: { xs: 1.5, md: 2.25 }, backgroundColor: 'background.default' }}>
        <PageHeader
          title="Shelter Facilities & Management"
          subtitle="Manage municipal emergency shelters, live occupancy, supply reserves, and utility readiness"
          actions={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => {
                setForm(emptyForm)
                setEditingId(null)
                setDialogOpen(true)
              }}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Add Shelter
            </Button>
          }
        />

        {/* Summary Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
          {summaryCards.map((card, idx) => (
            <StatCard key={idx} icon={card.icon} value={card.value} label={card.label} color={card.color} />
          ))}
        </Box>

        {/* Geospatial Map Section */}
        <SectionCard
          title="Shelter Geospatial Overview"
          subtitle={`Interactive map showing ${locations.length} emergency shelter locations across India`}
          sx={{ mb: 1.5, height: 'auto', alignSelf: 'start' }}
          contentSx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}
        >
          <MapView locations={locations} center={mapCenter} zoom={mapZoom} height="600px" />
        </SectionCard>

        {/* Shelter Directory & Filter Bar */}
        <SectionCard
          title="Shelters Directory"
          subtitle={`${filteredShelters.length} shelter records found · Click any shelter row to inspect live operational details`}
          sx={{ height: 'auto' }}
        >
          {/* Filter Bar */}
          <Paper sx={{ p: 1.5, mb: 2, borderRadius: 2, backgroundColor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault()
                setPage(0)
              }}
              sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, alignItems: 'center' }}
            >
              <TextField
                size="small"
                label="Search Shelter or Address"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(0)
                }}
                sx={{ flex: { xs: '1 1 100%', sm: '1 1 220px' } }}
              />

              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>City / Location</InputLabel>
                <Select
                  value={cityFilter}
                  label="City / Location"
                  onChange={(e) => {
                    setCityFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value="ALL">All Cities</MenuItem>
                  {citiesList.map(c => (
                    <MenuItem key={c} value={c}>{c}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Occupancy Status</InputLabel>
                <Select
                  value={occupancyStatusFilter}
                  label="Occupancy Status"
                  onChange={(e) => {
                    setOccupancyStatusFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value="ALL">All Occupancies</MenuItem>
                  <MenuItem value="AVAILABLE">Available (&lt;60%)</MenuItem>
                  <MenuItem value="BUSY">Busy (60% – 85%)</MenuItem>
                  <MenuItem value="FULL">Full / Critical (&gt;85%)</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 130 }}>
                <InputLabel>Food Status</InputLabel>
                <Select
                  value={foodFilter}
                  label="Food Status"
                  onChange={(e) => {
                    setFoodFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value="ALL">All</MenuItem>
                  <MenuItem value="SUFFICIENT">Sufficient</MenuItem>
                  <MenuItem value="LOW">Low</MenuItem>
                  <MenuItem value="CRITICAL">Critical</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 130 }}>
                <InputLabel>Water Status</InputLabel>
                <Select
                  value={waterFilter}
                  label="Water Status"
                  onChange={(e) => {
                    setWaterFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value="ALL">All</MenuItem>
                  <MenuItem value="OK">OK</MenuItem>
                  <MenuItem value="LOW">Low</MenuItem>
                  <MenuItem value="CRITICAL">Critical</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 130 }}>
                <InputLabel>Power</InputLabel>
                <Select
                  value={powerFilter}
                  label="Power"
                  onChange={(e) => {
                    setPowerFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value="ALL">All</MenuItem>
                  <MenuItem value="AVAILABLE">Available</MenuItem>
                  <MenuItem value="BACKUP_MODE">Backup Mode</MenuItem>
                  <MenuItem value="POWER_FAILURE">Failure</MenuItem>
                </Select>
              </FormControl>

              <Button
                variant="contained"
                type="submit"
                startIcon={<SearchIcon />}
                sx={{ textTransform: 'none', fontWeight: 600, height: 40 }}
              >
                Search
              </Button>

              <Button
                variant="outlined"
                color="inherit"
                startIcon={<ClearIcon />}
                onClick={handleResetFilters}
                sx={{ textTransform: 'none', height: 40 }}
              >
                Reset
              </Button>
            </Box>
          </Paper>

          {/* Table */}
          {filteredShelters.length === 0 ? (
            <EmptyState
              title="No shelters found"
              message="No shelter records matched your search criteria, or none are currently registered."
            />
          ) : (
            <>
              <TableContainer sx={{ width: '100%', overflowX: 'auto', borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'action.hover' }}>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Shelter Name</TableCell>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Location / Address</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Capacity</TableCell>
                      <TableCell sx={{ py: 1, px: 1.25, minWidth: 130, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Occupancy</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Food</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Water</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Power</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Medical Kits</TableCell>
                      <TableCell align="right" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedShelters.map((shelter) => {
                      const occPct = shelter.occupancyPercent != null
                        ? Math.round(shelter.occupancyPercent)
                        : shelter.capacity > 0 ? Math.round((shelter.occupancy / shelter.capacity) * 100) : 0

                      const occColor = occPct > 85 ? 'error' : occPct > 50 ? 'warning' : 'success'

                      const foodStatus = shelter.foodStatus || (shelter.foodAvailable ? 'SUFFICIENT' : 'CRITICAL')
                      const waterStatus = shelter.waterStatus || (shelter.waterAvailable ? 'OK' : 'CRITICAL')
                      const powerStatus = shelter.powerStatus || (shelter.powerAvailable ? 'AVAILABLE' : 'POWER_FAILURE')

                      const foodMeta = FOOD_META[foodStatus] || { label: foodStatus, color: 'default' }
                      const waterMeta = WATER_META[waterStatus] || { label: waterStatus, color: 'default' }
                      const powerMeta = POWER_META[powerStatus] || { label: powerStatus, color: 'default' }

                      return (
                        <TableRow
                          key={shelter.id}
                          hover
                          onClick={() => handleRowClick(shelter)}
                          sx={{ cursor: 'pointer', '&:last-child td': { borderBottom: 0 } }}
                        >
                          <TableCell sx={{ py: 0.75, px: 1.25 }}>
                            <Typography fontWeight={600} variant="body2">{shelter.name}</Typography>
                          </TableCell>
                          <TableCell sx={{ py: 0.75, px: 1.25, maxWidth: 220 }}>
                            <Typography variant="body2" noWrap display="block">
                              {shelter.address || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip label={shelter.capacity} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell sx={{ py: 0.75, px: 1.25 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <LinearProgress
                                variant="determinate"
                                value={Math.min(occPct, 100)}
                                color={occColor}
                                sx={{ flex: 1, height: 7, borderRadius: 4 }}
                              />
                              <Typography variant="caption" fontWeight={600} sx={{ minWidth: 30 }}>
                                {occPct}%
                              </Typography>
                            </Box>
                            <Typography variant="caption" color="text.secondary">
                              {shelter.occupancy} / {shelter.capacity}
                            </Typography>
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              icon={<RestaurantIcon sx={{ '&&': { fontSize: 15 } }} />}
                              label={foodMeta.label}
                              size="small"
                              color={foodMeta.color}
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              icon={<WaterDropIcon sx={{ '&&': { fontSize: 15 } }} />}
                              label={waterMeta.label}
                              size="small"
                              color={waterMeta.color}
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              icon={<BoltIcon sx={{ '&&': { fontSize: 15 } }} />}
                              label={powerMeta.label}
                              size="small"
                              color={powerMeta.color}
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              icon={<MedicalServicesIcon sx={{ '&&': { fontSize: 15 } }} />}
                              label={shelter.availableMedicalKits != null ? shelter.availableMedicalKits : (shelter.medicalKits || 0)}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="right" sx={{ py: 0.75, px: 1.25 }} onClick={(e) => e.stopPropagation()}>
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              <Tooltip title="Inspect Operational Status">
                                <IconButton size="small" color="primary" onClick={() => handleRowClick(shelter)}>
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Locate on Map">
                                <IconButton size="small" color="secondary" onClick={() => handleLocateOnMap(shelter)}>
                                  <LocationOnIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Edit Shelter">
                                <IconButton size="small" onClick={() => handleEdit(shelter)}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete Shelter">
                                <IconButton size="small" color="error" onClick={() => handleDelete(shelter.id)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={filteredShelters.length}
                page={page}
                onPageChange={(_, newPage) => setPage(newPage)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value, 10))
                  setPage(0)
                }}
                rowsPerPageOptions={[10, 25, 50, 100]}
                sx={{ borderTop: '1px solid', borderColor: 'divider', minHeight: 44, '& .MuiTablePagination-toolbar': { minHeight: 44 } }}
              />
            </>
          )}
        </SectionCard>

        {/* Shelter Operational Details Modal Dialog */}
        <Dialog open={operationsOpen} onClose={() => setOperationsOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ pb: 1 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1}>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  {selectedShelter?.name || 'Shelter Operations'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {selectedShelter?.address || 'Operational Status & Telemetry'}
                </Typography>
              </Box>
              {selectedShelter && (
                <Stack direction="row" spacing={1}>
                  {selectedShelter.status && (
                    <Chip
                      size="small"
                      label={STATUS_META[selectedShelter.status]?.label || selectedShelter.status}
                      color={STATUS_META[selectedShelter.status]?.color || 'default'}
                    />
                  )}
                  {selectedShelter.readinessScore != null && (
                    <Chip
                      size="small"
                      variant="outlined"
                      color="info"
                      label={`Readiness: ${Math.round(selectedShelter.readinessScore)}%`}
                    />
                  )}
                </Stack>
              )}
            </Stack>
          </DialogTitle>

          <DialogContent dividers>
            {selectedShelter && (() => {
              const occPct = selectedShelter.occupancyPercent != null
                ? Math.round(selectedShelter.occupancyPercent)
                : selectedShelter.capacity > 0 ? Math.round((selectedShelter.occupancy / selectedShelter.capacity) * 100) : 0

              const freeSpace = selectedShelter.availableSpace != null
                ? selectedShelter.availableSpace
                : Math.max(0, selectedShelter.capacity - selectedShelter.occupancy)

              const occColor = occPct > 85 ? 'error' : occPct > 50 ? 'warning' : 'success'

              const fm = FOOD_META[selectedShelter.foodStatus] || { label: selectedShelter.foodAvailable ? 'Sufficient' : 'Critical', color: selectedShelter.foodAvailable ? 'success' : 'error' }
              const wm = WATER_META[selectedShelter.waterStatus] || { label: selectedShelter.waterAvailable ? 'OK' : 'Critical', color: selectedShelter.waterAvailable ? 'success' : 'error' }
              const pm = POWER_META[selectedShelter.powerStatus] || { label: selectedShelter.powerAvailable ? 'Available' : 'Power Failure', color: selectedShelter.powerAvailable ? 'success' : 'error' }
              const cm = COMM_META[selectedShelter.commStatus] || { label: selectedShelter.internetAvailable !== false ? 'Online' : 'Offline', color: selectedShelter.internetAvailable !== false ? 'success' : 'error' }

              return (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                  {/* Occupancy Progress */}
                  <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        Occupancy Status · {selectedShelter.occupancy} / {selectedShelter.capacity} Occupants
                      </Typography>
                      <Typography variant="body2" fontWeight={700}>
                        {occPct}% ({freeSpace} space available)
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(occPct, 100)}
                      color={occColor}
                      sx={{ height: 10, borderRadius: 5 }}
                    />
                  </Box>

                  {/* Operational Logistics Grid */}
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                    {/* Food */}
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <RestaurantIcon fontSize="small" color="primary" />
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>Food Reserves</Typography>
                      </Stack>
                      <Typography variant="h6" fontWeight={700}>
                        {selectedShelter.foodPacks != null ? `${selectedShelter.foodPacks} packs` : (selectedShelter.foodAvailable ? 'Stocked' : 'None')}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {selectedShelter.foodDaysRemaining != null ? `${selectedShelter.foodDaysRemaining}d remaining` : 'Daily rations available'}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip size="small" label={fm.label} color={fm.color} />
                      </Box>
                    </Box>

                    {/* Water */}
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <WaterDropIcon fontSize="small" color="info" />
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>Water Supply</Typography>
                      </Stack>
                      <Typography variant="h6" fontWeight={700}>
                        {selectedShelter.waterLitres != null ? `${selectedShelter.waterLitres} L` : (selectedShelter.waterAvailable ? 'Clean Water OK' : 'Depleted')}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {selectedShelter.waterDaysRemaining != null ? `${selectedShelter.waterDaysRemaining}d remaining` : 'Potable water supply'}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip size="small" label={wm.label} color={wm.color} />
                      </Box>
                    </Box>

                    {/* Medical Kits */}
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <MedicalServicesIcon fontSize="small" color="error" />
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>Medical Kits</Typography>
                      </Stack>
                      <Typography variant="h6" fontWeight={700}>
                        {selectedShelter.availableMedicalKits != null ? `${selectedShelter.availableMedicalKits} free` : `${selectedShelter.medicalKits || 0} kits`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {selectedShelter.totalMedicalKits != null ? `${selectedShelter.totalMedicalKits} total kits in facility` : 'First-aid & trauma kits'}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip
                          size="small"
                          label={`${Math.round(selectedShelter.medicalReadinessPercent || 100)}% Readiness`}
                          color={selectedShelter.medicalReadinessPercent < 50 ? 'error' : 'success'}
                          variant="outlined"
                        />
                      </Box>
                    </Box>

                    {/* Power */}
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <BoltIcon fontSize="small" color="warning" />
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>Electricity & Generator</Typography>
                      </Stack>
                      <Typography variant="h6" fontWeight={700}>
                        {pm.label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {selectedShelter.generatorFuelPercent != null
                          ? `${selectedShelter.generatorFuelPercent}% fuel · ${selectedShelter.backupRuntimeHours || 0}h backup`
                          : 'Emergency generator backup'}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip size="small" label={pm.label} color={pm.color} />
                      </Box>
                    </Box>

                    {/* Internet / Communication */}
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        {selectedShelter.commStatus === 'OFFLINE' ? <WifiOffIcon fontSize="small" color="error" /> : <WifiIcon fontSize="small" color="success" />}
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>Communications</Typography>
                      </Stack>
                      <Typography variant="h6" fontWeight={700}>
                        {selectedShelter.networkType || 'Cellular / Satellite'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {selectedShelter.signalStrengthPercent != null ? `${selectedShelter.signalStrengthPercent}% signal strength` : 'Emergency radio connected'}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip size="small" label={cm.label} color={cm.color} />
                      </Box>
                    </Box>

                    {/* Sanitation */}
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <WcIcon fontSize="small" color="primary" />
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>Sanitation & Hygiene</Typography>
                      </Stack>
                      <Typography variant="h6" fontWeight={700}>
                        {selectedShelter.sanitationAvailable !== false ? 'Operational' : 'At Risk'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {selectedShelter.sanitationPercent != null ? `${selectedShelter.sanitationPercent}% sanitation score` : 'Clean toilets & waste disposal'}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip
                          size="small"
                          label={selectedShelter.sanitationAvailable !== false ? 'Sanitary' : 'Maintenance Needed'}
                          color={selectedShelter.sanitationAvailable !== false ? 'success' : 'error'}
                        />
                      </Box>
                    </Box>
                  </Box>

                  {/* Capacity Forecast */}
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <CalendarTodayIcon fontSize="small" color="primary" />
                        <Typography variant="subtitle2" fontWeight={700}>Capacity Forecast & Flow</Typography>
                      </Stack>
                      {selectedShelter.forecastTrend && (
                        <Chip
                          size="small"
                          icon={
                            selectedShelter.forecastTrend === 'RISING' ? <TrendingUpIcon /> :
                            selectedShelter.forecastTrend === 'FALLING' ? <TrendingDownIcon /> : <TrendingFlatIcon />
                          }
                          label={selectedShelter.forecastTrend}
                          color={selectedShelter.forecastTrend === 'RISING' ? 'warning' : 'default'}
                        />
                      )}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      +{selectedShelter.dailyArrivals || 0}/day arrivals · −{selectedShelter.dailyDepartures || 0}/day departures
                    </Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ mt: 0.5 }}>
                      {selectedShelter.estimatedDaysToFull == null
                        ? 'Stable capacity (net inflow ≤ 0)'
                        : selectedShelter.estimatedDaysToFull === 0
                        ? 'Currently at full capacity'
                        : `Estimated ~${selectedShelter.estimatedDaysToFull} days until full capacity`}
                    </Typography>
                  </Box>

                  {/* Contact & Location Info */}
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" sx={{ pt: 1 }}>
                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PhoneIcon fontSize="inherit" color="action" />
                      Contact: <strong>{selectedShelter.contact || 'No direct phone listed'}</strong>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Coordinates: {selectedShelter.latitude?.toFixed(4)}, {selectedShelter.longitude?.toFixed(4)}
                    </Typography>
                  </Stack>
                </Box>
              )
            })()}
          </DialogContent>

          <DialogActions>
            {selectedShelter && (
              <Button
                startIcon={<LocationOnIcon />}
                color="secondary"
                onClick={() => {
                  setOperationsOpen(false)
                  handleLocateOnMap(selectedShelter)
                }}
              >
                Locate on Map
              </Button>
            )}
            <Button onClick={() => setOperationsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Add / Edit Shelter Modal */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{editingId ? 'Edit Shelter' : 'Add Shelter'}</DialogTitle>
          <Box component="form" onSubmit={handleFormSubmit}>
            <DialogContent dividers>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, pt: 1 }}>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Shelter Name"
                    required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Contact Phone"
                    value={form.contact}
                    onChange={e => setForm({ ...form, contact: e.target.value })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Total Capacity"
                    type="number"
                    required
                    value={form.capacity}
                    onChange={e => setForm({ ...form, capacity: parseInt(e.target.value, 10) || 0 })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Current Occupancy"
                    type="number"
                    required
                    value={form.occupancy}
                    onChange={e => setForm({ ...form, occupancy: parseInt(e.target.value, 10) || 0 })}
                  />
                </Box>
                <Box>
                  <FormControl fullWidth size="small">
                    <InputLabel>Food Available</InputLabel>
                    <Select
                      label="Food Available"
                      value={form.foodAvailable ? 'true' : 'false'}
                      onChange={e => setForm({ ...form, foodAvailable: e.target.value === 'true' })}
                    >
                      <MenuItem value="true">Yes (Available)</MenuItem>
                      <MenuItem value="false">No (Depleted)</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
                <Box>
                  <FormControl fullWidth size="small">
                    <InputLabel>Water Available</InputLabel>
                    <Select
                      label="Water Available"
                      value={form.waterAvailable ? 'true' : 'false'}
                      onChange={e => setForm({ ...form, waterAvailable: e.target.value === 'true' })}
                    >
                      <MenuItem value="true">Yes (Available)</MenuItem>
                      <MenuItem value="false">No (Depleted)</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
                <Box>
                  <FormControl fullWidth size="small">
                    <InputLabel>Power / Electricity</InputLabel>
                    <Select
                      label="Power / Electricity"
                      value={form.powerAvailable ? 'true' : 'false'}
                      onChange={e => setForm({ ...form, powerAvailable: e.target.value === 'true' })}
                    >
                      <MenuItem value="true">Yes (Grid / Generator)</MenuItem>
                      <MenuItem value="false">No (Power Failure)</MenuItem>
                    </Select>
                  </FormControl>
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Medical Kits"
                    type="number"
                    value={form.medicalKits}
                    onChange={e => setForm({ ...form, medicalKits: parseInt(e.target.value, 10) || 0 })}
                  />
                </Box>
                <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' } }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Address"
                    value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Latitude"
                    type="number"
                    inputProps={{ step: 'any' }}
                    value={form.latitude}
                    onChange={e => setForm({ ...form, latitude: parseFloat(e.target.value) || 0 })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Longitude"
                    type="number"
                    inputProps={{ step: 'any' }}
                    value={form.longitude}
                    onChange={e => setForm({ ...form, longitude: parseFloat(e.target.value) || 0 })}
                  />
                </Box>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained">
                {editingId ? 'Update' : 'Add'} Shelter
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        <Footer />
      </Box>
    </Box>
  )
}
