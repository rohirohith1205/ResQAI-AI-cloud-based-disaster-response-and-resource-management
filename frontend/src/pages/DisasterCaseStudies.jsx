import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Button, Card, CardActions, CardContent, CardMedia, Chip, FormControl,
  Grid, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import ImageNotSupportedIcon from '@mui/icons-material/ImageNotSupported'

import Sidebar from '../components/Sidebar'
import PageHeader from '../components/PageHeader'
import Footer from '../components/Footer'
import EmptyState from '../components/EmptyState'
import { TableSkeleton } from '../components/LoadingSkeleton'
import { caseStudyApi, getStoredUserSafe } from '../services/api'
import toast from 'react-hot-toast'

const SEVERITIES = ['ALL', 'Low', 'Medium', 'High', 'Critical']
const severityColor = { Low: 'success', Medium: 'warning', High: 'error', Critical: 'error' }

export default function DisasterCaseStudies() {
  const navigate = useNavigate()
  const user = getStoredUserSafe()
  const isAdmin = user?.role === 'ADMIN'

  const [studies, setStudies] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [locationFilter, setLocationFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('ALL')
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [publishFilter, setPublishFilter] = useState(isAdmin ? 'ALL' : 'PUBLISHED')

  const loadStudies = useCallback(async () => {
    setLoading(true)
    try {
      const res = await caseStudyApi.getResolved(isAdmin ? {} : { publishedOnly: true })
      setStudies(Array.isArray(res.data) ? res.data : [])
    } catch {
      setStudies([])
      toast.error('Failed to load disaster case studies')
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => { loadStudies() }, [loadStudies])

  const availableTypes = useMemo(() => {
    const set = new Set(studies.map(s => s.disasterType).filter(Boolean))
    return ['ALL', ...Array.from(set).sort()]
  }, [studies])

  const availableYears = useMemo(() => {
    const set = new Set(studies.map(s => s.year).filter(y => y > 0))
    return ['ALL', ...Array.from(set).sort((a, b) => b - a)]
  }, [studies])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const loc = locationFilter.trim().toLowerCase()
    return studies.filter(s => {
      if (publishFilter === 'PUBLISHED' && !s.published) return false
      if (publishFilter === 'UNPUBLISHED' && s.published) return false
      if (typeFilter !== 'ALL' && (s.disasterType || '').toLowerCase() !== typeFilter.toLowerCase()) return false
      if (severityFilter !== 'ALL' && (s.severity || '').toLowerCase() !== severityFilter.toLowerCase()) return false
      if (yearFilter !== 'ALL' && String(s.year) !== String(yearFilter)) return false
      if (loc && !(s.location || '').toLowerCase().includes(loc)) return false
      if (q) {
        const hit = (s.title || '').toLowerCase().includes(q)
          || (s.disasterType || '').toLowerCase().includes(q)
          || (s.location || '').toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })
  }, [studies, search, typeFilter, locationFilter, yearFilter, severityFilter, publishFilter])

  const formatDate = (d) => d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Unavailable'

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Sidebar />
      <Box component="main" sx={{ flexGrow: 1, p: 3, display: 'flex', flexDirection: 'column' }}>
        <PageHeader
          title="Disaster Case Studies"
          subtitle="Historical documentation and lessons learned from resolved disaster operations"
        />

        {/* Search and Filters */}
        <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} flexWrap="wrap">
            <TextField
              size="small"
              placeholder="Search by disaster name or type…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              InputProps={{ startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }}
              sx={{ minWidth: 220, flex: 1 }}
            />
            <TextField
              size="small"
              placeholder="Filter location…"
              value={locationFilter}
              onChange={e => setLocationFilter(e.target.value)}
              sx={{ minWidth: 160 }}
            />
            <FormControl size="small" sx={{ minWidth: 145 }}>
              <InputLabel>Disaster Type</InputLabel>
              <Select label="Disaster Type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                {availableTypes.map(t => <MenuItem key={t} value={t}>{t === 'ALL' ? 'All Types' : t}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 115 }}>
              <InputLabel>Year</InputLabel>
              <Select label="Year" value={yearFilter} onChange={e => setYearFilter(e.target.value)}>
                {availableYears.map(y => <MenuItem key={y} value={y}>{y === 'ALL' ? 'All Years' : y}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 125 }}>
              <InputLabel>Severity</InputLabel>
              <Select label="Severity" value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}>
                {SEVERITIES.map(sv => <MenuItem key={sv} value={sv}>{sv === 'ALL' ? 'All Severities' : sv}</MenuItem>)}
              </Select>
            </FormControl>
            {isAdmin && (
              <FormControl size="small" sx={{ minWidth: 135 }}>
                <InputLabel>Visibility</InputLabel>
                <Select label="Visibility" value={publishFilter} onChange={e => setPublishFilter(e.target.value)}>
                  <MenuItem value="ALL">All</MenuItem>
                  <MenuItem value="PUBLISHED">Published</MenuItem>
                  <MenuItem value="UNPUBLISHED">Unpublished</MenuItem>
                </Select>
              </FormControl>
            )}
          </Stack>
        </Paper>

        {/* Resolved Disasters Card Grid */}
        <Box sx={{ flex: 1 }}>
          {loading ? (
            <TableSkeleton rows={6} />
          ) : filtered.length === 0 ? (
            <Paper variant="outlined" sx={{ p: 4 }}>
              <EmptyState
                title="No resolved disaster case studies found"
                message="Resolved disaster incidents will appear here automatically for documentation."
              />
            </Paper>
          ) : (
            <Grid container spacing={2.5}>
              {filtered.map(cs => (
                <Grid item xs={12} sm={6} md={4} key={cs.disasterId}>
                  <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 2 }}>
                    {cs.imageUrl ? (
                      <CardMedia
                        component="img"
                        height="168"
                        image={cs.imageUrl}
                        alt={cs.title}
                        sx={{ objectFit: 'cover' }}
                      />
                    ) : (
                      <Box sx={{
                        height: 168, bgcolor: 'action.hover',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        color: 'text.secondary', borderBottom: '1px solid', borderColor: 'divider'
                      }}>
                        <ImageNotSupportedIcon sx={{ fontSize: 34, mb: 0.5, opacity: 0.55 }} />
                        <Typography variant="caption">No disaster image</Typography>
                      </Box>
                    )}

                    <CardContent sx={{ flex: 1 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                        <Chip size="small" label={cs.disasterType || 'Incident'} color="primary" variant="outlined" />
                        <Stack direction="row" spacing={0.5}>
                          <Chip size="small" label={cs.severity || 'Unknown'} color={severityColor[cs.severity] || 'default'} />
                          <Chip size="small" label="Resolved" color="success" />
                        </Stack>
                      </Stack>

                      <Typography variant="h6" fontWeight={700} gutterBottom noWrap title={cs.title}>
                        {cs.title}
                      </Typography>

                      <Stack spacing={0.5} sx={{ mt: 1 }}>
                        <Stack direction="row" spacing={0.75} alignItems="center" color="text.secondary">
                          <LocationOnIcon sx={{ fontSize: 16 }} />
                          <Typography variant="body2" noWrap>{cs.location || 'Unavailable'}</Typography>
                        </Stack>
                        <Stack direction="row" spacing={0.75} alignItems="center" color="text.secondary">
                          <CalendarTodayIcon sx={{ fontSize: 15 }} />
                          <Typography variant="body2">{formatDate(cs.date)}</Typography>
                        </Stack>
                      </Stack>
                    </CardContent>

                    <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
                      <Button
                        fullWidth
                        variant="contained"
                        endIcon={<ArrowForwardIcon />}
                        onClick={() => navigate(`/case-studies/${cs.disasterId}`)}
                      >
                        View Case Study
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>

        <Footer />
      </Box>
    </Box>
  )
}
