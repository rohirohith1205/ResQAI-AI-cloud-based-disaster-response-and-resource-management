import React, { useState, useEffect, useMemo } from 'react'
import Sidebar from '../components/Sidebar'
import MapView from '../components/MapView'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import SectionCard from '../components/SectionCard'
import { StatsSkeleton, TableSkeleton } from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import { hospitalApi } from '../services/api'
import toast from 'react-hot-toast'
import {
  Box, Typography, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, IconButton, Paper, Tooltip, TablePagination, Stack
} from '@mui/material'
import LocalHospitalIcon from '@mui/icons-material/LocalHospital'
import HotelIcon from '@mui/icons-material/Hotel'
import HealingIcon from '@mui/icons-material/Healing'
import PersonIcon from '@mui/icons-material/Person'
import MedicalServicesIcon from '@mui/icons-material/MedicalServices'
import BloodtypeIcon from '@mui/icons-material/Bloodtype'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import VisibilityIcon from '@mui/icons-material/Visibility'
import SearchIcon from '@mui/icons-material/Search'
import ClearIcon from '@mui/icons-material/Clear'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import PhoneIcon from '@mui/icons-material/Phone'

const emptyForm = {
  name: '',
  availableBeds: 0,
  icuBeds: 0,
  doctorsAvailable: 0,
  emergencyContact: '',
  bloodBank: false,
  latitude: 20.5937,
  longitude: 78.9629,
  address: ''
}

export default function HospitalManagement() {
  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('ALL')
  const [bloodBankFilter, setBloodBankFilter] = useState('ALL')
  const [bedFilter, setBedFilter] = useState('ALL')

  // Map & Selected Item
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629])
  const [mapZoom, setMapZoom] = useState(5)
  const [selectedHospital, setSelectedHospital] = useState(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  // Form Modal (Add / Edit)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  // Pagination
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  useEffect(() => {
    loadHospitals()
  }, [])

  const loadHospitals = async () => {
    setLoading(true)
    try {
      const res = await hospitalApi.getAll()
      setHospitals(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      toast.error('Failed to load hospitals')
    } finally {
      setLoading(false)
    }
  }

  // Extract unique cities from hospital addresses
  const citiesList = useMemo(() => {
    const set = new Set()
    hospitals.forEach(h => {
      if (h.address) {
        const parts = h.address.split(',').map(p => p.trim())
        if (parts.length > 1) {
          set.add(parts[parts.length - 2] || parts[parts.length - 1])
        } else if (parts[0]) {
          set.add(parts[0])
        }
      }
    })
    return Array.from(set).sort()
  }, [hospitals])

  // Filtered hospitals
  const filteredHospitals = useMemo(() => {
    const q = search.trim().toLowerCase()
    return hospitals.filter(h => {
      if (q && !`${h.name} ${h.address} ${h.emergencyContact}`.toLowerCase().includes(q)) {
        return false
      }
      if (cityFilter !== 'ALL' && (!h.address || !h.address.toLowerCase().includes(cityFilter.toLowerCase()))) {
        return false
      }
      if (bloodBankFilter === 'AVAILABLE' && !h.bloodBank) return false
      if (bloodBankFilter === 'NONE' && h.bloodBank) return false
      if (bedFilter === 'HAS_BEDS' && h.availableBeds <= 0) return false
      if (bedFilter === 'FULL' && h.availableBeds > 0) return false
      if (bedFilter === 'ICU_AVAILABLE' && h.icuBeds <= 0) return false
      return true
    })
  }, [hospitals, search, cityFilter, bloodBankFilter, bedFilter])

  const paginatedHospitals = useMemo(() => {
    return filteredHospitals.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
  }, [filteredHospitals, page, rowsPerPage])

  const handleResetFilters = () => {
    setSearch('')
    setCityFilter('ALL')
    setBloodBankFilter('ALL')
    setBedFilter('ALL')
    setPage(0)
  }

  const handleViewDetails = (hospital) => {
    setSelectedHospital(hospital)
    setDetailsOpen(true)
  }

  const handleLocateOnMap = (hospital) => {
    if (hospital.latitude && hospital.longitude) {
      setMapCenter([hospital.latitude, hospital.longitude])
      setMapZoom(13)
      setSelectedHospital(hospital)
      window.scrollTo({ top: 120, behavior: 'smooth' })
      toast.success(`Located ${hospital.name} on map`)
    } else {
      toast.error('Coordinates not available for this hospital')
    }
  }

  const handleEdit = (h) => {
    setForm({
      name: h.name || '',
      availableBeds: h.availableBeds ?? 0,
      icuBeds: h.icuBeds ?? 0,
      doctorsAvailable: h.doctorsAvailable ?? 0,
      emergencyContact: h.emergencyContact || '',
      bloodBank: !!h.bloodBank,
      latitude: h.latitude || 20.5937,
      longitude: h.longitude || 78.9629,
      address: h.address || ''
    })
    setEditingId(h.id)
    setDialogOpen(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this hospital?')) return
    try {
      await hospitalApi.delete(id)
      toast.success('Hospital deleted successfully')
      loadHospitals()
    } catch {
      toast.error('Failed to delete hospital')
    }
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingId) {
        await hospitalApi.update(editingId, form)
        toast.success('Hospital updated successfully')
      } else {
        await hospitalApi.create(form)
        toast.success('Hospital added successfully')
      }
      setDialogOpen(false)
      setEditingId(null)
      setForm(emptyForm)
      loadHospitals()
    } catch {
      toast.error('Operation failed')
    }
  }

  // Geospatial map pins
  const locations = useMemo(() => {
    return hospitals.map(h => {
      const markerColor = h.availableBeds === 0 ? 'red' : h.availableBeds <= 10 ? 'orange' : 'green'
      return {
        entityType: 'HOSPITAL',
        entityId: h.id,
        name: h.name,
        latitude: h.latitude,
        longitude: h.longitude,
        status: `Beds: ${h.availableBeds} • ICU: ${h.icuBeds} • Doctors: ${h.doctorsAvailable}`,
        markerColor
      }
    })
  }, [hospitals])

  // Summary Stat cards
  const totalBeds = useMemo(() => hospitals.reduce((sum, h) => sum + (h.availableBeds || 0), 0), [hospitals])
  const totalIcuBeds = useMemo(() => hospitals.reduce((sum, h) => sum + (h.icuBeds || 0), 0), [hospitals])
  const totalDoctors = useMemo(() => hospitals.reduce((sum, h) => sum + (h.doctorsAvailable || 0), 0), [hospitals])

  const summaryCards = [
    {
      icon: <LocalHospitalIcon />,
      value: hospitals.length,
      label: 'Total Hospitals',
      color: 'primary.main'
    },
    {
      icon: <HotelIcon />,
      value: totalBeds,
      label: 'Total Available Beds',
      color: 'success.main'
    },
    {
      icon: <HealingIcon />,
      value: totalIcuBeds,
      label: 'ICU Beds',
      color: 'warning.main'
    },
    {
      icon: <PersonIcon />,
      value: totalDoctors,
      label: 'Available Doctors',
      color: 'info.main'
    }
  ]

  if (loading) {
    return (
      <Box sx={{ display: 'flex' }}>
        <Sidebar />
        <Box sx={{ flex: 1, p: { xs: 1.5, md: 2.25 }, backgroundColor: 'background.default' }}>
          <StatsSkeleton />
          <Box sx={{ mt: 2 }}><TableSkeleton /></Box>
        </Box>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box component="main" sx={{ flex: 1, p: { xs: 1.5, md: 2.25 }, backgroundColor: 'background.default', minHeight: '100vh' }}>
        <PageHeader
          title="Hospital Facilities & Management"
          subtitle="Manage municipal hospitals, bed capacities, ICU readiness, medical staffing, and blood bank availability"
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
              Add Hospital
            </Button>
          }
        />

        {/* Summary Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
          {summaryCards.map((card, idx) => (
            <StatCard key={idx} icon={card.icon} value={card.value} label={card.label} color={card.color} />
          ))}
        </Box>

        {/* Geospatial Overview Map */}
        <SectionCard
          title="Hospital Geospatial Overview"
          subtitle={`Interactive map showing ${locations.length} hospital facilities across India`}
          sx={{ mb: 1.5, height: 'auto', alignSelf: 'start' }}
          contentSx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}
        >
          <MapView locations={locations} center={mapCenter} zoom={mapZoom} height="600px" />
        </SectionCard>

        {/* Hospitals Directory & Filters */}
        <SectionCard
          title="Hospitals Directory"
          subtitle={`${filteredHospitals.length} hospital records found in database`}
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
                label="Search Hospital Name or Address"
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
                <InputLabel>Blood Bank</InputLabel>
                <Select
                  value={bloodBankFilter}
                  label="Blood Bank"
                  onChange={(e) => {
                    setBloodBankFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value="ALL">All Blood Banks</MenuItem>
                  <MenuItem value="AVAILABLE">Available</MenuItem>
                  <MenuItem value="NONE">Not Available</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Bed Availability</InputLabel>
                <Select
                  value={bedFilter}
                  label="Bed Availability"
                  onChange={(e) => {
                    setBedFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value="ALL">All Statuses</MenuItem>
                  <MenuItem value="HAS_BEDS">Has Available Beds (&gt;0)</MenuItem>
                  <MenuItem value="ICU_AVAILABLE">ICU Available (&gt;0)</MenuItem>
                  <MenuItem value="FULL">No Beds (Full / Critical)</MenuItem>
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
          {filteredHospitals.length === 0 ? (
            <EmptyState
              title="No hospitals found"
              message="No hospital records matched your search criteria, or none are currently registered."
            />
          ) : (
            <>
              <TableContainer sx={{ width: '100%', overflowX: 'auto', borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'action.hover' }}>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Hospital Name</TableCell>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Location / Address</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Available Beds</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>ICU Beds</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Doctors</TableCell>
                      <TableCell align="center" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Blood Bank</TableCell>
                      <TableCell sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Emergency Contact</TableCell>
                      <TableCell align="right" sx={{ py: 1, px: 1.25, fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedHospitals.map((hospital) => {
                      const hasBeds = hospital.availableBeds > 0
                      const hasIcu = hospital.icuBeds > 0
                      const bedColor = hospital.availableBeds > 10 ? 'success' : hospital.availableBeds > 0 ? 'warning' : 'error'

                      return (
                        <TableRow key={hospital.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                          <TableCell sx={{ py: 0.75, px: 1.25 }}>
                            <Typography fontWeight={600} variant="body2">{hospital.name}</Typography>
                          </TableCell>
                          <TableCell sx={{ py: 0.75, px: 1.25, maxWidth: 220 }}>
                            <Typography variant="body2" noWrap display="block">
                              {hospital.address || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              label={hospital.availableBeds}
                              size="small"
                              color={bedColor}
                              variant={hasBeds ? 'filled' : 'outlined'}
                            />
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              label={hospital.icuBeds}
                              size="small"
                              color={hasIcu ? 'secondary' : 'default'}
                              variant={hasIcu ? 'filled' : 'outlined'}
                            />
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              icon={<MedicalServicesIcon sx={{ '&&': { fontSize: 16 } }} />}
                              label={hospital.doctorsAvailable}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="center" sx={{ py: 0.75, px: 1.25 }}>
                            <Chip
                              icon={<BloodtypeIcon sx={{ '&&': { fontSize: 16 } }} />}
                              label={hospital.bloodBank ? 'Available' : 'None'}
                              size="small"
                              color={hospital.bloodBank ? 'success' : 'default'}
                              variant={hospital.bloodBank ? 'filled' : 'outlined'}
                            />
                          </TableCell>
                          <TableCell sx={{ py: 0.75, px: 1.25 }}>
                            <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <PhoneIcon fontSize="inherit" color="action" />
                              {hospital.emergencyContact || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell align="right" sx={{ py: 0.75, px: 1.25 }}>
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              <Tooltip title="View Hospital Details">
                                <IconButton size="small" color="primary" onClick={() => handleViewDetails(hospital)}>
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Locate on Map">
                                <IconButton size="small" color="secondary" onClick={() => handleLocateOnMap(hospital)}>
                                  <LocationOnIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Edit Hospital">
                                <IconButton size="small" onClick={() => handleEdit(hospital)}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete Hospital">
                                <IconButton size="small" color="error" onClick={() => handleDelete(hospital.id)}>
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
                count={filteredHospitals.length}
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

        {/* View Details Modal */}
        <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>
            {selectedHospital?.name || 'Hospital Details'}
          </DialogTitle>
          <DialogContent dividers>
            {selectedHospital && (
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <Box sx={{ gridColumn: 'span 2' }}>
                  <Typography variant="caption" color="text.secondary">Address</Typography>
                  <Typography variant="body1" fontWeight={500}>{selectedHospital.address || 'Address not listed'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Emergency Contact</Typography>
                  <Typography variant="body1" fontWeight={500}>{selectedHospital.emergencyContact || '—'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Blood Bank</Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      icon={<BloodtypeIcon sx={{ '&&': { fontSize: 16 } }} />}
                      label={selectedHospital.bloodBank ? 'Available' : 'Not Available'}
                      size="small"
                      color={selectedHospital.bloodBank ? 'success' : 'default'}
                    />
                  </Box>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Available Beds</Typography>
                  <Typography variant="body1" fontWeight={600} color={selectedHospital.availableBeds > 0 ? 'success.main' : 'error.main'}>
                    {selectedHospital.availableBeds} Beds
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">ICU Beds</Typography>
                  <Typography variant="body1" fontWeight={600} color="secondary.main">
                    {selectedHospital.icuBeds} Beds
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Medical Staff</Typography>
                  <Typography variant="body1" fontWeight={500}>
                    {selectedHospital.doctorsAvailable} Available Doctors
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Coordinates</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedHospital.latitude?.toFixed(4)}, {selectedHospital.longitude?.toFixed(4)}
                  </Typography>
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            {selectedHospital && (
              <Button
                startIcon={<LocationOnIcon />}
                color="secondary"
                onClick={() => {
                  setDetailsOpen(false)
                  handleLocateOnMap(selectedHospital)
                }}
              >
                Locate on Map
              </Button>
            )}
            <Button onClick={() => setDetailsOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Add / Edit Hospital Modal */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>{editingId ? 'Edit Hospital' : 'Add Hospital'}</DialogTitle>
          <Box component="form" onSubmit={handleFormSubmit}>
            <DialogContent dividers>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, pt: 1 }}>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Hospital Name"
                    required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Emergency Contact"
                    value={form.emergencyContact}
                    onChange={e => setForm({ ...form, emergencyContact: e.target.value })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Available Beds"
                    type="number"
                    required
                    value={form.availableBeds}
                    onChange={e => setForm({ ...form, availableBeds: parseInt(e.target.value, 10) || 0 })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="ICU Beds"
                    type="number"
                    required
                    value={form.icuBeds}
                    onChange={e => setForm({ ...form, icuBeds: parseInt(e.target.value, 10) || 0 })}
                  />
                </Box>
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    label="Doctors Available"
                    type="number"
                    value={form.doctorsAvailable}
                    onChange={e => setForm({ ...form, doctorsAvailable: parseInt(e.target.value, 10) || 0 })}
                  />
                </Box>
                <Box>
                  <FormControl fullWidth size="small">
                    <InputLabel>Blood Bank</InputLabel>
                    <Select
                      label="Blood Bank"
                      value={form.bloodBank ? 'true' : 'false'}
                      onChange={e => setForm({ ...form, bloodBank: e.target.value === 'true' })}
                    >
                      <MenuItem value="true">Available</MenuItem>
                      <MenuItem value="false">Not Available</MenuItem>
                    </Select>
                  </FormControl>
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
                {editingId ? 'Update' : 'Add'} Hospital
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        <Footer />
      </Box>
    </Box>
  )
}
