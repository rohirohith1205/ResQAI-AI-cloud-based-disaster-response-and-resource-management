import React, { useState, useEffect, useMemo, useRef } from 'react'
import Sidebar from '../components/Sidebar'
import MapView from '../components/MapView'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import SectionCard from '../components/SectionCard'
import { StatsSkeleton, TableSkeleton } from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import { fireStationApi } from '../services/api'
import toast from 'react-hot-toast'
import {
  Box, Typography, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Grid, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, IconButton, Paper, Tooltip, TablePagination, Stack
} from '@mui/material'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import FireTruckIcon from '@mui/icons-material/FireTruck'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import VisibilityIcon from '@mui/icons-material/Visibility'
import SearchIcon from '@mui/icons-material/Search'
import ClearIcon from '@mui/icons-material/Clear'
import PeopleIcon from '@mui/icons-material/People'

export default function FireDepartment() {
  const [stations, setStations] = useState([])
  const [stats, setStats] = useState({
    totalStations: 0,
    totalFireEngines: 0,
    availableFireEngines: 0,
    unavailableStations: 0
  })
  const [loading, setLoading] = useState(true)
  const [loadingList, setLoadingList] = useState(false)
  const isMountedRef = useRef(false)

  // Filters
  const [search, setSearch] = useState('')
  const [stateFilter, setStateFilter] = useState('ALL')
  const [cityFilter, setCityFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [statesList, setStatesList] = useState([])
  const [citiesList, setCitiesList] = useState([])

  // Detail Modal & Map Focus
  const [selectedStation, setSelectedStation] = useState(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629])
  const [mapZoom, setMapZoom] = useState(5)

  // Pagination
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    if (isMountedRef.current) {
      loadStations()
    } else {
      isMountedRef.current = true
    }
  }, [stateFilter, cityFilter, statusFilter])

  const loadInitialData = async () => {
    setLoading(true)
    try {
      const [statsRes, statesRes, citiesRes] = await Promise.allSettled([
        fireStationApi.getStats(),
        fireStationApi.getStates(),
        fireStationApi.getCities()
      ])

      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data)
      }
      if (statesRes.status === 'fulfilled' && Array.isArray(statesRes.value?.data)) {
        setStatesList(statesRes.value.data)
      }
      if (citiesRes.status === 'fulfilled' && Array.isArray(citiesRes.value?.data)) {
        setCitiesList(citiesRes.value.data)
      }

      await loadStations()
    } catch (err) {
      toast.error('Failed to load fire department data')
    } finally {
      setLoading(false)
    }
  }

  const loadStations = async () => {
    setLoadingList(true)
    try {
      const params = {}
      if (search.trim()) params.search = search.trim()
      if (stateFilter !== 'ALL') params.state = stateFilter
      if (cityFilter !== 'ALL') params.city = cityFilter
      if (statusFilter !== 'ALL') params.status = statusFilter

      const res = await fireStationApi.getAll(params)
      setStations(Array.isArray(res.data) ? res.data : [])
      setPage(0)
    } catch (err) {
      toast.error('Failed to filter fire stations')
    } finally {
      setLoadingList(false)
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    loadStations()
  }

  const handleResetFilters = () => {
    setSearch('')
    setStateFilter('ALL')
    setCityFilter('ALL')
    setStatusFilter('ALL')
    setTimeout(() => {
      fireStationApi.getAll({}).then(res => setStations(res.data || []))
    }, 50)
  }

  const handleViewDetails = (station) => {
    setSelectedStation(station)
    setDetailsOpen(true)
  }

  const handleLocateOnMap = (station) => {
    if (station.latitude && station.longitude) {
      setMapCenter([station.latitude, station.longitude])
      setMapZoom(13)
      setSelectedStation(station)
      // Scroll to map smoothly
      window.scrollTo({ top: 120, behavior: 'smooth' })
      toast.success(`Located ${station.name} on map`)
    } else {
      toast.error('Coordinates not available for this station')
    }
  }

  const locations = useMemo(() => {
    return stations.map(s => {
      const isOperational = s.status === 'OPERATIONAL'
      const hasEngines = s.availableFireEngines > 0
      const markerColor = !isOperational ? 'gray' : hasEngines ? 'red' : 'orange'
      return {
        entityType: 'FIRE_STATION',
        entityId: s.id,
        name: s.name,
        latitude: s.latitude,
        longitude: s.longitude,
        status: `${s.status} • Engines: ${s.availableFireEngines}/${s.fireEngines}`,
        markerColor
      }
    })
  }, [stations])

  const summaryCards = [
    {
      icon: <LocalFireDepartmentIcon />,
      value: stats.totalStations,
      label: 'Total Fire Stations',
      color: 'primary.main'
    },
    {
      icon: <FireTruckIcon />,
      value: stats.totalFireEngines,
      label: 'Total Fire Engines',
      color: 'info.main'
    },
    {
      icon: <CheckCircleIcon />,
      value: stats.availableFireEngines,
      label: 'Available Fire Engines',
      color: 'success.main'
    },
    {
      icon: <WarningAmberIcon />,
      value: stats.unavailableStations,
      label: 'Unavailable / Limited Stations',
      color: 'warning.main'
    }
  ]

  const paginatedStations = stations.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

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
          title="Fire Department Operations"
          subtitle="Manage municipal fire stations, emergency fire engines, personnel, and operational readiness"
        />

        {/* Summary Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
          {summaryCards.map((card, idx) => (
            <StatCard key={idx} icon={card.icon} value={card.value} label={card.label} color={card.color} />
          ))}
        </Box>

        {/* Map Section */}
        <SectionCard
          title="Fire Stations Geospatial Overview"
          subtitle={`Interactive map showing ${locations.length} station locations across India`}
          sx={{ mb: 1.5, height: 'auto', alignSelf: 'start' }}
          contentSx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}
        >
          <MapView locations={locations} center={mapCenter} zoom={mapZoom} height="600px" />
        </SectionCard>

        {/* Records & Filters Section */}
        <SectionCard
          title="Fire Stations Directory"
          subtitle={`${stations.length} fire station records found in database`}
          sx={{ height: 'auto' }}
        >
          {/* Filter Bar */}
          <Paper sx={{ p: 1.5, mb: 2, borderRadius: 2, backgroundColor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
            <Box component="form" onSubmit={handleSearchSubmit} sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, alignItems: 'center' }}>
              <TextField
                size="small"
                label="Search Station or Address"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ flex: { xs: '1 1 100%', sm: '1 1 220px' } }}
              />

              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>State</InputLabel>
                <Select
                  value={stateFilter}
                  label="State"
                  onChange={(e) => setStateFilter(e.target.value)}
                >
                  <MenuItem value="ALL">All States</MenuItem>
                  {statesList.map(st => (
                    <MenuItem key={st} value={st}>{st}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>City</InputLabel>
                <Select
                  value={cityFilter}
                  label="City"
                  onChange={(e) => setCityFilter(e.target.value)}
                >
                  <MenuItem value="ALL">All Cities</MenuItem>
                  {citiesList.map(c => (
                    <MenuItem key={c} value={c}>{c}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={statusFilter}
                  label="Status"
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <MenuItem value="ALL">All Statuses</MenuItem>
                  <MenuItem value="OPERATIONAL">OPERATIONAL</MenuItem>
                  <MenuItem value="LIMITED">LIMITED</MenuItem>
                  <MenuItem value="INACTIVE">INACTIVE</MenuItem>
                </Select>
              </FormControl>

              <Button
                variant="contained"
                type="submit"
                startIcon={<SearchIcon />}
                disabled={loadingList}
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
          {loadingList ? (
            <TableSkeleton />
          ) : stations.length === 0 ? (
            <EmptyState
              title="No fire stations found"
              message="No fire station records matched your search criteria, or no records exist in the database."
            />
          ) : (
            <>
              <TableContainer sx={{ width: '100%', overflowX: 'auto', borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'action.hover' }}>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Station Name</TableCell>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>City & State</TableCell>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Address</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Personnel</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Total Engines</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Available Engines</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Status</TableCell>
                      <TableCell align="right" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedStations.map((station) => {
                      const isOper = station.status === 'OPERATIONAL'
                      const hasEngines = station.availableFireEngines > 0

                      return (
                        <TableRow key={station.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                          <TableCell sx={{ py: 0.75, px: 1.25 }}>
                            <Typography fontWeight={600} variant="body2">{station.name}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">{station.city}, {station.state}</Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 220 }}>
                            <Typography variant="caption" color="text.secondary" noWrap display="block">
                              {station.address || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              icon={<PeopleIcon sx={{ '&&': { fontSize: 16 } }} />}
                              label={station.personnelCount}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Chip label={station.fireEngines} size="small" />
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              label={station.availableFireEngines}
                              size="small"
                              color={hasEngines ? 'success' : 'error'}
                              variant={hasEngines ? 'filled' : 'outlined'}
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              label={station.status}
                              size="small"
                              color={isOper ? 'success' : 'warning'}
                              variant={isOper ? 'filled' : 'outlined'}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              <Tooltip title="View Station Details">
                                <IconButton size="small" color="primary" onClick={() => handleViewDetails(station)}>
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Locate on Map">
                                <IconButton size="small" color="secondary" onClick={() => handleLocateOnMap(station)}>
                                  <LocationOnIcon fontSize="small" />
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
                count={stations.length}
                page={page}
                onPageChange={(_, newPage) => setPage(newPage)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value, 10))
                  setPage(0)
                }}
                rowsPerPageOptions={[10, 25, 50, 100]}
              />
            </>
          )}
        </SectionCard>

        {/* Station Details Modal Dialog */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>
            {selectedStation?.name || 'Fire Station Details'}
          </DialogTitle>
          <DialogContent dividers>
            {selectedStation && (
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <Box sx={{ gridColumn: 'span 2' }}>
                  <Typography variant="caption" color="text.secondary">Address</Typography>
                  <Typography variant="body1" fontWeight={500}>{selectedStation.address || 'Address not listed'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">City & State</Typography>
                  <Typography variant="body1" fontWeight={500}>{selectedStation.city}, {selectedStation.state}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Operational Status</Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      label={selectedStation.status}
                      size="small"
                      color={selectedStation.status === 'OPERATIONAL' ? 'success' : 'warning'}
                    />
                  </Box>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Fire Engines (Total / Available)</Typography>
                  <Typography variant="body1" fontWeight={600}>
                    {selectedStation.availableFireEngines} / {selectedStation.fireEngines} Available
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Personnel Staffing</Typography>
                  <Typography variant="body1" fontWeight={600}>
                    {selectedStation.personnelCount} Personnel
                  </Typography>
                </Box>
                <Box sx={{ gridColumn: 'span 2' }}>
                  <Typography variant="caption" color="text.secondary">Geographic Coordinates</Typography>
                  <Typography variant="body2" fontFamily="monospace">
                    Lat: {selectedStation.latitude?.toFixed(6)}, Lon: {selectedStation.longitude?.toFixed(6)}
                  </Typography>
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            {selectedStation && (
              <Button
                startIcon={<LocationOnIcon />}
                color="secondary"
                onClick={() => {
                  setDetailsOpen(false)
                  handleLocateOnMap(selectedStation)
                }}
              >
                Locate on Map
              </Button>
            )}
            <Button onClick={() => setDetailsOpen(false)} variant="contained">
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  )
}
