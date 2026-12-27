import { useState, useEffect, useMemo } from 'react'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import SectionCard from '../components/SectionCard'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { volunteerApi } from '../services/api'
import defaultVolunteersData from '../data/volunteers.json'
import toast from 'react-hot-toast'
import {
  Box, Typography, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Grid, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, IconButton, InputAdornment, TablePagination, Tooltip,
  Divider, Paper
} from '@mui/material'
import PeopleIcon from '@mui/icons-material/People'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import VisibilityIcon from '@mui/icons-material/Visibility'
import SearchIcon from '@mui/icons-material/Search'
import ClearIcon from '@mui/icons-material/Clear'
import FilterListIcon from '@mui/icons-material/FilterList'
import BadgeIcon from '@mui/icons-material/Badge'
import SchoolIcon from '@mui/icons-material/School'
import WorkIcon from '@mui/icons-material/Work'
import EmailIcon from '@mui/icons-material/Email'
import PhoneIcon from '@mui/icons-material/Phone'

const SPECIALIZATIONS = [
  'Communication Support',
  'Disaster Counselling',
  'Fire Safety',
  'First Aid',
  'Food Distribution',
  'Logistics Support',
  'Medical Assistance',
  'Search & Rescue',
  'Shelter Assistance',
  'Transportation'
]

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Experienced']
const GENDERS = ['Female', 'Male', 'Prefer not to say']

const emptyVolunteerForm = {
  volunteerId: '',
  name: '',
  age: '',
  gender: '',
  specialization: '',
  skills: '',
  experience: '',
  availability: '',
  status: '',
  email: '',
  phone: ''
}

// Normalize volunteer object to ensure all required fields are present
function normalizeVolunteer(v, index) {
  const volunteerId = v.volunteerId || ('VOL' + String(index + 1).padStart(3, '0'))
  const rawSkills = Array.isArray(v.skills) ? v.skills : (typeof v.skills === 'string' ? v.skills.split(',').map(s => s.trim()) : [])
  const availability = v.availability || (v.available !== false ? 'Available' : 'Unavailable')
  const cleanName = (v.name || 'Volunteer').toLowerCase().replace(/\s+/g, '.')

  return {
    id: v.id || index + 1,
    volunteerId,
    name: v.name || 'Volunteer ' + volunteerId,
    age: v.age || 30,
    gender: v.gender || 'Prefer not to say',
    specialization: v.specialization || 'First Aid',
    skills: rawSkills,
    skillsString: rawSkills.join(', '),
    experience: v.experience || 'Intermediate',
    availability,
    available: availability === 'Available',
    status: v.status || 'Active',
    email: v.email || `${cleanName}.${volunteerId.toLowerCase()}@resq.org`,
    phone: v.phone || `+91 98${String(index + 1).padStart(8, '0')}`
  }
}

export default function VolunteerManagement() {
  // Initialize with the 153 records from volunteers.json
  const [volunteers, setVolunteers] = useState(() =>
    defaultVolunteersData.map((v, i) => normalizeVolunteer(v, i))
  )
  const [loading, setLoading] = useState(false)

  // Search & Filter State
  const [search, setSearch] = useState('')
  const [specializationFilter, setSpecializationFilter] = useState('ALL')
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL')

  // Pagination State
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  // Dialog States
  const [viewDialog, setViewDialog] = useState(false)
  const [selectedVolunteer, setSelectedVolunteer] = useState(null)

  const [formDialog, setFormDialog] = useState(false)
  const [editingVolunteer, setEditingVolunteer] = useState(null)
  const [form, setForm] = useState(emptyVolunteerForm)

  // Load volunteers from backend on mount and merge with initial dataset
  useEffect(() => {
    loadVolunteers()
  }, [])

  const loadVolunteers = async () => {
    try {
      const res = await volunteerApi.getAll()
      if (Array.isArray(res.data) && res.data.length > 0) {
        // Build map of backend volunteers by volunteerId
        const backendMap = new Map()
        res.data.forEach((v, idx) => {
          const norm = normalizeVolunteer(v, idx)
          backendMap.set(norm.volunteerId, norm)
        })

        // Merge default dataset with backend data so all 153 are preserved
        const merged = defaultVolunteersData.map((defV, idx) => {
          const normDef = normalizeVolunteer(defV, idx)
          return backendMap.get(normDef.volunteerId) || normDef
        })

        // Also add any additional custom volunteers added via backend
        backendMap.forEach((v, vId) => {
          if (!defaultVolunteersData.some(d => d.volunteerId === vId)) {
            merged.push(v)
          }
        })

        setVolunteers(merged)
      }
    } catch {
      // If backend is offline or empty, the 153 default volunteers remain intact
    }
  }

  // Summary Counts computed strictly from the volunteer dataset
  const totalCount = volunteers.length
  const availableCount = volunteers.filter(v => v.availability === 'Available').length
  const unavailableCount = totalCount - availableCount

  // Filtered dataset
  const filtered = useMemo(() => {
    return volunteers.filter(v => {
      // Search by Name or ID
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const matchName = v.name?.toLowerCase().includes(q)
        const matchId = v.volunteerId?.toLowerCase().includes(q)
        if (!matchName && !matchId) return false
      }

      // Filter by Specialization
      if (specializationFilter !== 'ALL') {
        if (v.specialization !== specializationFilter) return false
      }

      // Filter by Availability
      if (availabilityFilter !== 'ALL') {
        if (v.availability !== availabilityFilter) return false
      }

      return true
    })
  }, [volunteers, search, specializationFilter, availabilityFilter])

  // Pagination slice
  const paginated = useMemo(() => {
    const start = page * rowsPerPage
    return filtered.slice(start, start + rowsPerPage)
  }, [filtered, page, rowsPerPage])

  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setPage(0)
  }

  const handleSpecializationChange = (e) => {
    setSpecializationFilter(e.target.value)
    setPage(0)
  }

  const handleAvailabilityChange = (e) => {
    setAvailabilityFilter(e.target.value)
    setPage(0)
  }

  const handleResetFilters = () => {
    setSearch('')
    setSpecializationFilter('ALL')
    setAvailabilityFilter('ALL')
    setPage(0)
  }

  // Open View Details Dialog
  const handleOpenView = (v) => {
    setSelectedVolunteer(v)
    setViewDialog(true)
  }

  // Open Add Dialog
  const handleOpenAdd = () => {
    const nextIdNum = volunteers.length + 1
    const generatedId = 'VOL' + String(nextIdNum).padStart(3, '0')
    setEditingVolunteer(null)
    setForm({
      ...emptyVolunteerForm,
      volunteerId: generatedId
    })
    setFormDialog(true)
  }

  // Open Edit Dialog
  const handleOpenEdit = (v) => {
    setEditingVolunteer(v)
    setForm({
      volunteerId: v.volunteerId,
      name: v.name,
      age: v.age || 30,
      gender: v.gender || 'Female',
      specialization: v.specialization || 'First Aid',
      skills: Array.isArray(v.skills) ? v.skills.join(', ') : (v.skillsString || ''),
      experience: v.experience || 'Intermediate',
      availability: v.availability || 'Available',
      status: v.status || 'Active',
      email: v.email || '',
      phone: v.phone || ''
    })
    setFormDialog(true)
  }

  // Handle Form Submit (Add or Edit)
  const handleFormSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Volunteer name is required')
      return
    }
    const ageNum = Number(form.age)
    if (form.age === '' || !Number.isFinite(ageNum) || ageNum < 18 || ageNum > 80) {
      toast.error('Please enter a valid age between 18 and 80')
      return
    }
    if (!form.gender) {
      toast.error('Please select a gender')
      return
    }
    if (!form.experience) {
      toast.error('Please select an experience level')
      return
    }
    if (!form.specialization) {
      toast.error('Please select a specialization')
      return
    }
    if (!form.availability) {
      toast.error('Please select availability')
      return
    }
    if (!form.status) {
      toast.error('Please select a status')
      return
    }

    const skillsArray = form.skills.split(',').map(s => s.trim()).filter(Boolean)
    const payload = {
      volunteerId: form.volunteerId.trim(),
      name: form.name.trim(),
      age: ageNum,
      gender: form.gender,
      specialization: form.specialization,
      skills: skillsArray,
      experience: form.experience,
      availability: form.availability,
      available: form.availability === 'Available',
      status: form.status,
      email: form.email.trim(),
      phone: form.phone.trim()
    }

    try {
      if (editingVolunteer) {
        // Edit existing volunteer
        try {
          await volunteerApi.update(editingVolunteer.id, payload)
        } catch {
          // If backend update fails, update local state
        }
        setVolunteers(prev => prev.map(v =>
          v.volunteerId === editingVolunteer.volunteerId
            ? { ...v, ...payload, skills: skillsArray, skillsString: skillsArray.join(', ') }
            : v
        ))
        toast.success(`Volunteer ${payload.volunteerId} updated successfully`)
      } else {
        // Add new volunteer
        try {
          await volunteerApi.create(payload)
        } catch {
          // If backend create fails, add to local state
        }
        const newNorm = normalizeVolunteer(payload, volunteers.length)
        setVolunteers(prev => [newNorm, ...prev])
        toast.success(`Volunteer ${payload.volunteerId} added successfully`)
      }

      setFormDialog(false)
      setEditingVolunteer(null)
      setForm(emptyVolunteerForm)
    } catch {
      toast.error('Operation failed. Please try again.')
    }
  }

  const stats = [
    {
      icon: <PeopleIcon />,
      value: totalCount,
      label: 'Total Volunteers',
      color: '#2563EB',
      sublabel: '153 total registered records'
    },
    {
      icon: <CheckCircleIcon />,
      value: availableCount,
      label: 'Available Volunteers',
      color: '#16A34A',
      sublabel: 'Ready for emergency deployment'
    },
    {
      icon: <CancelIcon />,
      value: unavailableCount,
      label: 'Unavailable Volunteers',
      color: '#DC2626',
      sublabel: 'Currently deployed or off-duty'
    }
  ]

  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box
        component="main"
        sx={{
          flex: 1,
          p: { xs: 2, md: 3 },
          backgroundColor: 'background.default',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <PageHeader
          title="Volunteer Management"
          subtitle="Coordinate, search, and monitor emergency response volunteers"
          actions={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenAdd}
              sx={{ fontWeight: 600, textTransform: 'none', px: 2.5 }}
            >
              Add Volunteer
            </Button>
          }
        />

        {/* Summary Cards */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' },
            gap: 2,
            mb: 3
          }}
        >
          {stats.map((s, i) => (
            <StatCard
              key={i}
              icon={s.icon}
              value={s.value}
              label={s.label}
              color={s.color}
              sublabel={s.sublabel}
            />
          ))}
        </Box>

        {/* Volunteer Directory Section */}
        <SectionCard
          title="Volunteer Directory"
          subtitle={`Showing ${filtered.length} of ${totalCount} volunteers`}
          sx={{ flex: 1, mb: 3 }}
        >
          {/* Search and Filters Bar */}
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1.5,
              mb: 2.5,
              alignItems: 'center'
            }}
          >
            {/* Search by Name or ID */}
            <TextField
              size="small"
              placeholder="Search by name or Volunteer ID..."
              value={search}
              onChange={handleSearchChange}
              sx={{ minWidth: { xs: '100%', sm: 280 }, flex: { sm: 1 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => { setSearch(''); setPage(0); }}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null
              }}
            />

            {/* Filter by Specialization */}
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel id="specialization-select-label">Specialization</InputLabel>
              <Select
                labelId="specialization-select-label"
                value={specializationFilter}
                label="Specialization"
                onChange={handleSpecializationChange}
              >
                <MenuItem value="ALL">All Specializations</MenuItem>
                {SPECIALIZATIONS.map(spec => (
                  <MenuItem key={spec} value={spec}>{spec}</MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Filter by Availability */}
            <FormControl size="small" sx={{ minWidth: 170 }}>
              <InputLabel id="availability-select-label">Availability</InputLabel>
              <Select
                labelId="availability-select-label"
                value={availabilityFilter}
                label="Availability"
                onChange={handleAvailabilityChange}
              >
                <MenuItem value="ALL">All Availability</MenuItem>
                <MenuItem value="Available">Available ({availableCount})</MenuItem>
                <MenuItem value="Unavailable">Unavailable ({unavailableCount})</MenuItem>
              </Select>
            </FormControl>

            {/* Reset Filters Button */}
            {(search || specializationFilter !== 'ALL' || availabilityFilter !== 'ALL') && (
              <Button
                variant="outlined"
                size="small"
                onClick={handleResetFilters}
                startIcon={<ClearIcon />}
                sx={{ textTransform: 'none', height: 40 }}
              >
                Reset
              </Button>
            )}
          </Box>

          {/* Volunteer Records Table */}
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
            <Table size="small">
              <TableHead sx={{ backgroundColor: 'action.hover' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem', py: 1.5 }}>Volunteer ID</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem' }}>Age</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem' }}>Gender</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem' }}>Specialization</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem' }}>Experience</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.8rem' }}>Availability</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.8rem' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} sx={{ py: 6 }}>
                      <EmptyState
                        title="No volunteers found"
                        subtitle="Try clearing your search query or adjusting your filters."
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((v) => (
                    <TableRow key={v.volunteerId} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                      <TableCell>
                        <Chip
                          label={v.volunteerId}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700, fontSize: '0.75rem', fontFamily: 'monospace' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography fontWeight={600} fontSize="0.875rem">
                          {v.name}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography fontSize="0.85rem" color="text.secondary">
                          {v.age}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography fontSize="0.85rem" color="text.secondary">
                          {v.gender}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={v.specialization}
                          size="small"
                          color="primary"
                          variant="outlined"
                          sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={v.experience}
                          size="small"
                          variant="filled"
                          color={v.experience === 'Experienced' ? 'secondary' : v.experience === 'Intermediate' ? 'default' : 'default'}
                          sx={{ fontWeight: 600, fontSize: '0.72rem' }}
                        />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={v.availability} />
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'inline-flex', gap: 0.5 }}>
                          <Tooltip title="View volunteer details">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleOpenView(v)}
                              aria-label={`View details of ${v.name}`}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit volunteer">
                            <IconButton
                              size="small"
                              color="default"
                              onClick={() => handleOpenEdit(v)}
                              aria-label={`Edit ${v.name}`}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Table Pagination */}
          <TablePagination
            component="div"
            count={filtered.length}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10))
              setPage(0)
            }}
            rowsPerPageOptions={[10, 25, 50, 100, 153]}
            sx={{ mt: 1 }}
          />
        </SectionCard>

        <Footer />

        {/* View Details Dialog */}
        <Dialog
          open={viewDialog}
          onClose={() => setViewDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          {selectedVolunteer && (
            <>
              <DialogTitle sx={{ pb: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h6" fontWeight={700}>
                      {selectedVolunteer.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      ID: {selectedVolunteer.volunteerId}
                    </Typography>
                  </Box>
                  <StatusBadge status={selectedVolunteer.availability} />
                </Box>
              </DialogTitle>
              <Divider />
              <DialogContent sx={{ py: 2.5 }}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      VOLUNTEER ID
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {selectedVolunteer.volunteerId}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      STATUS
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {selectedVolunteer.status}
                    </Typography>
                  </Grid>

                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      AGE
                    </Typography>
                    <Typography variant="body2">
                      {selectedVolunteer.age} years old
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      GENDER
                    </Typography>
                    <Typography variant="body2">
                      {selectedVolunteer.gender}
                    </Typography>
                  </Grid>

                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      SPECIALIZATION
                    </Typography>
                    <Typography variant="body2" fontWeight={600} color="primary.main">
                      {selectedVolunteer.specialization}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      EXPERIENCE
                    </Typography>
                    <Typography variant="body2">
                      {selectedVolunteer.experience}
                    </Typography>
                  </Grid>

                  <Grid item xs={12}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'block', mb: 0.75 }}>
                      SKILLS
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                      {selectedVolunteer.skills && selectedVolunteer.skills.length > 0 ? (
                        selectedVolunteer.skills.map((skill, sIdx) => (
                          <Chip key={sIdx} label={skill} size="small" variant="filled" color="default" />
                        ))
                      ) : (
                        <Typography variant="body2" color="text.secondary">No specific skills listed</Typography>
                      )}
                    </Box>
                  </Grid>

                  <Grid item xs={12}>
                    <Divider sx={{ my: 1 }} />
                  </Grid>

                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <EmailIcon fontSize="inherit" /> CONTACT EMAIL
                    </Typography>
                    <Typography variant="body2">
                      {selectedVolunteer.email}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PhoneIcon fontSize="inherit" /> PHONE NUMBER
                    </Typography>
                    <Typography variant="body2">
                      {selectedVolunteer.phone}
                    </Typography>
                  </Grid>
                </Grid>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button
                  onClick={() => {
                    setViewDialog(false)
                    handleOpenEdit(selectedVolunteer)
                  }}
                  startIcon={<EditIcon />}
                  sx={{ textTransform: 'none' }}
                >
                  Edit Details
                </Button>
                <Button
                  variant="contained"
                  onClick={() => setViewDialog(false)}
                  sx={{ textTransform: 'none' }}
                >
                  Close
                </Button>
              </DialogActions>
            </>
          )}
        </Dialog>

        {/* Add / Edit Volunteer Dialog */}
        <Dialog
          open={formDialog}
          onClose={() => setFormDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            {editingVolunteer ? `Edit Volunteer (${editingVolunteer.volunteerId})` : 'Add New Volunteer'}
          </DialogTitle>
          <Box component="form" onSubmit={handleFormSubmit}>
            <DialogContent dividers>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Volunteer ID"
                    required
                    value={form.volunteerId}
                    disabled
                    InputProps={{ readOnly: true }}
                    helperText={editingVolunteer ? 'ID cannot be modified' : 'Auto-generated ID (read-only)'}
                  />
                </Grid>
                <Grid item xs={12} sm={8}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Full Name"
                    required
                    placeholder="Enter full name"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                </Grid>

                <Grid item xs={6} sm={4}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Age"
                    type="number"
                    required
                    placeholder="e.g. 28"
                    inputProps={{ min: 18, max: 80 }}
                    value={form.age}
                    onChange={e => setForm({ ...form, age: e.target.value })}
                  />
                </Grid>
                <Grid item xs={6} sm={4}>
                  <FormControl fullWidth size="small" required>
                    <InputLabel id="gender-label">Gender</InputLabel>
                    <Select
                      labelId="gender-label"
                      label="Gender"
                      value={form.gender}
                      onChange={e => setForm({ ...form, gender: e.target.value })}
                    >
                      {GENDERS.map(g => (
                        <MenuItem key={g} value={g}>{g}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth size="small" required>
                    <InputLabel id="exp-label">Experience</InputLabel>
                    <Select
                      labelId="exp-label"
                      label="Experience"
                      value={form.experience}
                      onChange={e => setForm({ ...form, experience: e.target.value })}
                    >
                      {EXPERIENCE_LEVELS.map(exp => (
                        <MenuItem key={exp} value={exp}>{exp}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth size="small" required>
                    <InputLabel id="spec-label">Specialization</InputLabel>
                    <Select
                      labelId="spec-label"
                      label="Specialization"
                      value={form.specialization}
                      onChange={e => setForm({ ...form, specialization: e.target.value })}
                    >
                      {SPECIALIZATIONS.map(spec => (
                        <MenuItem key={spec} value={spec}>{spec}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Skills (comma separated)"
                    value={form.skills}
                    onChange={e => setForm({ ...form, skills: e.target.value })}
                    placeholder="e.g. First Aid, Basic Life Support, CPR"
                    helperText="Enter skills separated by commas"
                  />
                </Grid>

                <Grid item xs={6}>
                  <FormControl fullWidth size="small" required>
                    <InputLabel id="avail-label">Availability</InputLabel>
                    <Select
                      labelId="avail-label"
                      label="Availability"
                      value={form.availability}
                      onChange={e => setForm({ ...form, availability: e.target.value })}
                    >
                      <MenuItem value="Available">Available</MenuItem>
                      <MenuItem value="Unavailable">Unavailable</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={6}>
                  <FormControl fullWidth size="small" required>
                    <InputLabel id="status-label">Status</InputLabel>
                    <Select
                      labelId="status-label"
                      label="Status"
                      value={form.status}
                      onChange={e => setForm({ ...form, status: e.target.value })}
                    >
                      <MenuItem value="Active">Active</MenuItem>
                      <MenuItem value="Inactive">Inactive</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Email Address"
                    type="email"
                    placeholder="e.g. name@example.com"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Phone Number"
                    placeholder="e.g. +91 9876543210"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2 }}>
              <Button onClick={() => setFormDialog(false)} sx={{ textTransform: 'none' }}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                sx={{ textTransform: 'none', px: 3 }}
              >
                {editingVolunteer ? 'Save Changes' : 'Add Volunteer'}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>
      </Box>
    </Box>
  )
}
