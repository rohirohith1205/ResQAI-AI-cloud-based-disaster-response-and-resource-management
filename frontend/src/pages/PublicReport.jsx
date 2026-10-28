import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Box, Button, Card, CardContent, CircularProgress, Divider, FormControl,
  FormControlLabel, MenuItem, Paper, Radio, RadioGroup, Stack, TextField, Typography,
} from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import CrisisAlertIcon from '@mui/icons-material/CrisisAlert'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import MyLocationIcon from '@mui/icons-material/MyLocation'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import SendIcon from '@mui/icons-material/Send'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import TrackChangesIcon from '@mui/icons-material/TrackChanges'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import { DISASTER_TYPES } from '../constants/disaster'
import { publicReportApi } from '../services/api'
import FileUploadDropzone from '../components/FileUploadDropzone'
import LiveMap from '../components/LiveMap'
import { lightTheme } from '../theme'
import toast from 'react-hot-toast'

const INITIAL_FORM = {
  disasterType: '',
  reporterName: '',
  reporterMobile: '',
  reporterEmail: '',
  description: '',
}

const INITIAL_LOCATION = { address: '', latitude: '', longitude: '' }

const inputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    backgroundColor: '#fff',
    '& fieldset': { borderColor: '#cbd5e1' },
    '&:hover fieldset': { borderColor: '#64748b' },
    '&.Mui-focused fieldset': { borderColor: '#17365d' },
  },
  '& .MuiInputLabel-root.Mui-focused': { color: '#17365d' },
}

const sectionTitleSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  color: '#17365d',
  fontWeight: 700,
  mb: 1.5,
}

function featureAddress(properties = {}) {
  const street = [properties.housenumber, properties.street].filter(Boolean).join(' ')
  return [...new Set([
    street,
    properties.name && properties.name !== street ? properties.name : '',
    properties.district,
    properties.city,
    properties.state,
    properties.country,
  ].filter(Boolean))].join(', ')
}

function featureLocation(feature) {
  const [longitude, latitude] = feature.geometry.coordinates
  return {
    address: featureAddress(feature.properties) || feature.properties?.name || '',
    latitude: Number(latitude).toFixed(6),
    longitude: Number(longitude).toFixed(6),
  }
}

function validCoordinates(latitude, longitude) {
  if (latitude == null || longitude == null) return false
  const lat = Number(latitude)
  const lng = Number(longitude)
  return latitude !== '' && longitude !== '' && Number.isFinite(lat) && Number.isFinite(lng)
    && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
    && !(lat === 0 && lng === 0)
}

export default function PublicReport() {
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL_FORM)
  const [locationDraft, setLocationDraft] = useState(INITIAL_LOCATION)
  const [reporterAtLocation, setReporterAtLocation] = useState('')
  const [addressSearchEnabled, setAddressSearchEnabled] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [geocoding, setGeocoding] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationConfirmed, setLocationConfirmed] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [coordinateError, setCoordinateError] = useState('')
  const [attachments, setAttachments] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)
  const [mapRevision, setMapRevision] = useState(0)
  const geocodeRequest = useRef(0)
  const locationRequest = useRef(0)

  useEffect(() => {
    if (!addressSearchEnabled || locationDraft.address.trim().length < 3) {
      setSuggestions([])
      setGeocoding(false)
      return undefined
    }

    const controller = new AbortController()
    const requestId = ++geocodeRequest.current
    const timer = window.setTimeout(async () => {
      setGeocoding(true)
      setLocationError('')
      try {
        const query = encodeURIComponent(locationDraft.address.trim())
        const response = await fetch(
          `https://photon.komoot.io/api/?q=${query}&limit=5&lang=en`,
          { signal: controller.signal }
        )
        if (!response.ok) throw new Error('Address search is temporarily unavailable')
        const data = await response.json()
        if (requestId === geocodeRequest.current) setSuggestions(data.features || [])
      } catch (error) {
        if (error.name !== 'AbortError' && requestId === geocodeRequest.current) {
          setSuggestions([])
          setLocationError('Could not search that address. Try a more specific address or enter coordinates manually.')
        }
      } finally {
        if (requestId === geocodeRequest.current) setGeocoding(false)
      }
    }, 500)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [addressSearchEnabled, locationDraft.address])

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setForm(previous => ({ ...previous, [name]: value }))
    setErrors(previous => ({ ...previous, [name]: '' }))
  }

  const handleLocationModeChange = (event) => {
    const value = event.target.value
    locationRequest.current += 1
    geocodeRequest.current += 1
    setLocating(false)
    setReporterAtLocation(value)
    setAddressSearchEnabled(value === 'no')
    setLocationDraft(INITIAL_LOCATION)
    setLocationConfirmed(false)
    setSuggestions([])
    setLocationError('')
    setCoordinateError('')
  }

  const handleAddressChange = (event) => {
    geocodeRequest.current += 1
    setAddressSearchEnabled(true)
    setLocationDraft(previous => ({ ...previous, address: event.target.value, latitude: '', longitude: '' }))
    setLocationConfirmed(false)
    setSuggestions([])
    setCoordinateError('')
  }

  const selectSuggestion = (feature) => {
    geocodeRequest.current += 1
    setAddressSearchEnabled(false)
    setLocationDraft(featureLocation(feature))
    setSuggestions([])
    setLocationError('')
    setCoordinateError('')
    setLocationConfirmed(false)
    setMapRevision(value => value + 1)
  }

  const detectLocation = () => {
    if (reporterAtLocation !== 'yes') return
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported. Enter the incident address below instead.')
      setAddressSearchEnabled(true)
      return
    }

    setLocating(true)
    setLocationError('')
    const requestId = ++locationRequest.current
    navigator.geolocation.getCurrentPosition(async position => {
      if (requestId !== locationRequest.current || reporterAtLocation !== 'yes') return
      const latitude = position.coords.latitude.toFixed(6)
      const longitude = position.coords.longitude.toFixed(6)
      const fallbackAddress = `Coordinates ${latitude}, ${longitude}`
      setAddressSearchEnabled(false)
      setLocationDraft({ address: fallbackAddress, latitude, longitude })
      setLocationConfirmed(false)
      setMapRevision(value => value + 1)
      setLocating(false)

      const geocodeRequestId = ++geocodeRequest.current
      try {
        const response = await fetch(
          `https://photon.komoot.io/reverse?lon=${longitude}&lat=${latitude}&lang=en`,
        )
        if (!response.ok) throw new Error('Reverse geocoding unavailable')
        const data = await response.json()
        if (geocodeRequestId === geocodeRequest.current) {
          const label = data.features?.[0]
            ? featureAddress(data.features[0].properties)
            : ''
          if (label) {
            setLocationDraft(previous => ({ ...previous, address: label }))
          } else {
            setLocationDraft(previous => ({ ...previous, address: '' }))
            setAddressSearchEnabled(true)
            setLocationError('GPS coordinates were captured, but no address was found. Enter the incident address manually.')
          }
        }
      } catch {
        if (geocodeRequestId === geocodeRequest.current) {
          setLocationDraft(previous => ({ ...previous, address: '' }))
          setAddressSearchEnabled(true)
          setLocationError('GPS coordinates were captured, but the address could not be resolved. Confirm the coordinates or enter an address.')
        }
      } finally {
        if (geocodeRequestId === geocodeRequest.current) setLocating(false)
      }
    }, error => {
      if (requestId !== locationRequest.current) return
      setLocating(false)
      setAddressSearchEnabled(true)
      const message = error.code === error.PERMISSION_DENIED
        ? 'Location permission was denied. Enter the incident address manually.'
        : 'Could not get your current location. Enter the incident address manually.'
      setLocationError(message)
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 30000 })
  }

  const handleCoordinateChange = (event) => {
    const { name, value } = event.target
    setLocationDraft(previous => ({ ...previous, [name]: value }))
    setLocationConfirmed(false)
    setCoordinateError('')
    setMapRevision(value => value + 1)
  }

  const confirmLocation = () => {
    if (!locationDraft.address.trim()) {
      setCoordinateError('Enter an incident address or select a search result.')
      return
    }
    if (!validCoordinates(locationDraft.latitude, locationDraft.longitude)) {
      setCoordinateError('Select an address result, use GPS, or enter valid latitude and longitude.')
      return
    }
    setCoordinateError('')
    setLocationConfirmed(true)
    setMapRevision(value => value + 1)
  }

  const resetForm = () => {
    locationRequest.current += 1
    geocodeRequest.current += 1
    setForm(INITIAL_FORM)
    setLocationDraft(INITIAL_LOCATION)
    setReporterAtLocation('')
    setAddressSearchEnabled(false)
    setSuggestions([])
    setLocationConfirmed(false)
    setLocationError('')
    setCoordinateError('')
    setAttachments([])
    setErrors({})
  }

  const validate = () => {
    const next = {}
    if (!form.disasterType) next.disasterType = 'Select the disaster type.'
    if (form.reporterMobile.trim() && !/^[+0-9\-() ]{8,15}$/.test(form.reporterMobile.trim())) {
      next.reporterMobile = 'Enter a valid mobile number.'
    }
    if (form.reporterEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.reporterEmail.trim())) {
      next.reporterEmail = 'Enter a valid email address.'
    }
    if (!locationConfirmed || !validCoordinates(locationDraft.latitude, locationDraft.longitude)
        || !locationDraft.address.trim()) {
      setCoordinateError('Confirm the incident address and coordinates before submitting.')
    }
    setErrors(next)
    return Object.keys(next).length === 0 && locationConfirmed
      && validCoordinates(locationDraft.latitude, locationDraft.longitude)
      && Boolean(locationDraft.address.trim())
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) {
      toast.error('Choose a disaster type and confirm its location to continue.')
      return
    }

    setLoading(true)
    try {
      const payload = {
        disasterType: form.disasterType,
        address: locationDraft.address.trim(),
        latitude: Number(locationDraft.latitude),
        longitude: Number(locationDraft.longitude),
        reporterName: form.reporterName.trim() || null,
        reporterMobile: form.reporterMobile.trim() || null,
        reporterEmail: form.reporterEmail.trim() || null,
        description: form.description.trim(),
        attachments: attachments.map(({ id, ...attachment }) => attachment),
      }
      const response = await publicReportApi.submit(payload)
      if (response.status < 200 || response.status >= 300 || !response.data) {
        throw new Error('The reporting service did not confirm receipt.')
      }
      setSuccess(response.data)
      toast.success('Your disaster report was received.')
    } catch (error) {
      const responseData = error.response?.data
      const message = responseData && typeof responseData === 'object'
        ? Object.values(responseData).filter(Boolean).join('. ')
        : error.message
      toast.error(message || 'Could not submit the report. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const mapLocation = validCoordinates(locationDraft.latitude, locationDraft.longitude)
    ? [{
        entityType: 'DISASTER',
        entityId: 'public-report-draft',
        name: form.disasterType || 'Incident location',
        latitude: Number(locationDraft.latitude),
        longitude: Number(locationDraft.longitude),
        markerColor: 'red',
        status: locationConfirmed ? 'CONFIRMED' : 'PENDING CONFIRMATION',
      }]
    : []
  const mapCenter = mapLocation.length
    ? [mapLocation[0].latitude, mapLocation[0].longitude]
    : [20.5937, 78.9629]

  return (
    <ThemeProvider theme={lightTheme}>
      <Box sx={{ minHeight: '100vh', bgcolor: '#f1f5f9', color: '#172b45', px: { xs: 1.5, sm: 2.5 }, py: { xs: 2, md: 3 } }}>
        <Box sx={{ maxWidth: 1380, mx: 'auto' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <CrisisAlertIcon sx={{ color: '#17365d', fontSize: 24 }} />
              <Box>
                <Typography sx={{ color: '#17365d', fontWeight: 750, fontSize: '1rem', lineHeight: 1.2 }}>
                  Public Disaster Reporting
                </Typography>
                <Typography variant="caption" color="text.secondary">No login required</Typography>
              </Box>
            </Box>
            <Button size="small" startIcon={<TrackChangesIcon />} onClick={() => navigate('/track-report')} sx={{ color: '#17365d', textTransform: 'none' }}>
              Track a report
            </Button>
          </Box>

          {success ? (
            <Card variant="outlined" sx={{ maxWidth: 680, mx: 'auto', borderColor: '#cbd5e1', borderRadius: '10px' }}>
              <CardContent sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
                <CheckCircleOutlineIcon sx={{ color: '#15803d', fontSize: 42, mb: 1 }} />
                <Typography variant="h5" sx={{ color: '#17365d', fontWeight: 750 }}>Report received</Typography>
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                  The reporting service confirmed your submission.
                </Typography>
                {(success.reportId || success.id) && (
                  <Paper variant="outlined" sx={{ p: 2, mt: 2, borderColor: '#cbd5e1', bgcolor: '#f8fafc' }}>
                    <Typography variant="caption" color="text.secondary" display="block">Reference ID</Typography>
                    <Typography sx={{ fontFamily: 'monospace', fontSize: '1.35rem', fontWeight: 700, color: '#17365d' }}>
                      {success.reportId || success.id}
                    </Typography>
                  </Paper>
                )}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="center" sx={{ mt: 2.5 }}>
                  {success.reportId && <Button variant="contained" onClick={() => navigate(`/track-report?reportId=${encodeURIComponent(success.reportId)}`)} startIcon={<TrackChangesIcon />} sx={{ bgcolor: '#17365d', textTransform: 'none' }}>Track report</Button>}
                  <Button variant="outlined" onClick={() => { setSuccess(null); resetForm() }} startIcon={<RestartAltIcon />} sx={{ borderColor: '#94a3b8', color: '#17365d', textTransform: 'none' }}>Submit another</Button>
                </Stack>
              </CardContent>
            </Card>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 3fr) minmax(320px, 2fr)' }, gap: 2, alignItems: 'start' }}>
              <Card variant="outlined" sx={{ borderColor: '#cbd5e1', borderRadius: '10px' }}>
                <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                  <Typography variant="h6" sx={{ color: '#17365d', fontWeight: 750 }}>Report an incident</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                    Select the disaster type and confirm where it happened. Contact details and evidence are optional.
                  </Typography>

                  <Box component="form" onSubmit={handleSubmit} noValidate>
                    <Divider sx={{ my: 2 }} />
                    <Typography sx={sectionTitleSx}><CrisisAlertIcon fontSize="small" /> Incident information</Typography>
                    <TextField
                      select fullWidth required label="Disaster type" name="disasterType"
                      value={form.disasterType} onChange={handleFormChange} sx={inputSx}
                      error={!!errors.disasterType} helperText={errors.disasterType || 'Select the event you are reporting.'}
                    >
                      <MenuItem value="">Select disaster type</MenuItem>
                      {DISASTER_TYPES.map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                    </TextField>

                    <Divider sx={{ my: 2 }} />
                    <Typography sx={sectionTitleSx}><LocationOnIcon fontSize="small" /> Are you at the disaster location?</Typography>
                    <FormControl component="fieldset" fullWidth>
                      <RadioGroup row value={reporterAtLocation} onChange={handleLocationModeChange}>
                        <FormControlLabel value="yes" control={<Radio size="small" sx={{ color: '#64748b', '&.Mui-checked': { color: '#17365d' } }} />} label="Yes, I'm at the disaster location" />
                        <FormControlLabel value="no" control={<Radio size="small" sx={{ color: '#64748b', '&.Mui-checked': { color: '#17365d' } }} />} label="No, I'm reporting from somewhere else" />
                      </RadioGroup>
                    </FormControl>

                    {reporterAtLocation === 'yes' && (
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 0.75, mb: 1.5 }}>
                        <Button variant="contained" onClick={detectLocation} disabled={locating} startIcon={locating ? <CircularProgress size={16} color="inherit" /> : <MyLocationIcon />} sx={{ bgcolor: '#17365d', textTransform: 'none', alignSelf: 'flex-start' }}>
                          {locating ? 'Getting current location…' : 'Use My Current Location'}
                        </Button>
                        <Button variant="text" onClick={() => { setAddressSearchEnabled(true); setLocationError('') }} sx={{ color: '#17365d', textTransform: 'none' }}>
                          Enter an address instead
                        </Button>
                      </Stack>
                    )}

                    {(reporterAtLocation === 'no' || addressSearchEnabled) && (
                      <Box sx={{ position: 'relative', mb: 1.5 }}>
                        <TextField
                          fullWidth label="Incident address" placeholder="Area, street, city, state"
                          value={locationDraft.address} onChange={handleAddressChange} sx={inputSx}
                          helperText="For example: Bellandur, Bengaluru, Karnataka, India"
                          autoComplete="off"
                        />
                        {geocoding && <CircularProgress size={18} sx={{ position: 'absolute', right: 14, top: 16, color: '#17365d' }} />}
                        {suggestions.length > 0 && (
                          <Paper variant="outlined" sx={{ mt: 0.5, borderColor: '#cbd5e1', maxHeight: 220, overflowY: 'auto' }}>
                            {suggestions.map((feature, index) => {
                              const label = featureAddress(feature.properties) || feature.properties?.name || 'Location result'
                              return <Button key={`${label}-${index}`} fullWidth onClick={() => selectSuggestion(feature)} sx={{ justifyContent: 'flex-start', px: 1.5, py: 1, color: '#172b45', textAlign: 'left', textTransform: 'none', borderRadius: 0, borderBottom: '1px solid #e2e8f0' }}>
                                <LocationOnIcon fontSize="small" sx={{ mr: 1, color: '#64748b', flexShrink: 0 }} />
                                <Typography variant="body2">{label}</Typography>
                              </Button>
                            })}
                          </Paper>
                        )}
                      </Box>
                    )}

                    {locationError && <Typography role="alert" variant="body2" sx={{ color: '#b91c1c', mb: 1 }}>{locationError}</Typography>}

                    {(validCoordinates(locationDraft.latitude, locationDraft.longitude) || locationDraft.address) && (
                      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.25, mt: 1 }}>
                        <TextField fullWidth label="Incident latitude" name="latitude" type="number" value={locationDraft.latitude} onChange={handleCoordinateChange} sx={inputSx} inputProps={{ step: 'any', min: -90, max: 90 }} />
                        <TextField fullWidth label="Incident longitude" name="longitude" type="number" value={locationDraft.longitude} onChange={handleCoordinateChange} sx={inputSx} inputProps={{ step: 'any', min: -180, max: 180 }} />
                      </Box>
                    )}
                    {coordinateError && <Typography role="alert" variant="body2" sx={{ color: '#b91c1c', mt: 0.75 }}>{coordinateError}</Typography>}

                    {(locationDraft.address || validCoordinates(locationDraft.latitude, locationDraft.longitude)) && (
                      <Box sx={{ mt: 1.25, p: 1.25, border: '1px solid', borderColor: locationConfirmed ? '#86efac' : '#cbd5e1', borderRadius: '8px', bgcolor: locationConfirmed ? '#f0fdf4' : '#f8fafc' }}>
                        <Typography variant="body2" sx={{ fontWeight: 650, color: '#17365d' }}>
                          {locationConfirmed ? 'Incident location confirmed' : 'Confirm this incident location'}
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.25, color: '#475569', overflowWrap: 'anywhere' }}>
                          {locationDraft.address || 'Address not resolved'}
                        </Typography>
                        {validCoordinates(locationDraft.latitude, locationDraft.longitude) && <Typography variant="caption" color="text.secondary">{locationDraft.latitude}, {locationDraft.longitude}</Typography>}
                        <Button size="small" variant={locationConfirmed ? 'outlined' : 'contained'} disabled={locating} onClick={confirmLocation} sx={{ display: 'flex', mt: 1, bgcolor: locationConfirmed ? undefined : '#17365d', color: locationConfirmed ? '#17365d' : '#fff', textTransform: 'none' }}>
                          {locationConfirmed ? 'Confirm again' : 'Confirm Incident Location'}
                        </Button>
                      </Box>
                    )}

                    <Divider sx={{ my: 2 }} />
                    <Typography sx={sectionTitleSx}><PersonOutlineIcon fontSize="small" /> Reporter information <Typography component="span" variant="caption" color="text.secondary" sx={{ fontWeight: 400 }}>Optional</Typography></Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 1.25 }}>
                      <TextField fullWidth label="Name (optional)" name="reporterName" value={form.reporterName} onChange={handleFormChange} sx={inputSx} inputProps={{ maxLength: 100 }} InputProps={{ startAdornment: <PersonOutlineIcon fontSize="small" sx={{ mr: 1, color: '#64748b' }} /> }} />
                      <TextField fullWidth label="Mobile number (optional)" name="reporterMobile" value={form.reporterMobile} onChange={handleFormChange} error={!!errors.reporterMobile} helperText={errors.reporterMobile} sx={inputSx} inputProps={{ maxLength: 15 }} InputProps={{ startAdornment: <PhoneOutlinedIcon fontSize="small" sx={{ mr: 1, color: '#64748b' }} /> }} />
                      <TextField fullWidth label="Email (optional)" name="reporterEmail" type="email" value={form.reporterEmail} onChange={handleFormChange} error={!!errors.reporterEmail} helperText={errors.reporterEmail} sx={{ ...inputSx, gridColumn: { sm: '1 / -1' } }} inputProps={{ maxLength: 100 }} InputProps={{ startAdornment: <EmailOutlinedIcon fontSize="small" sx={{ mr: 1, color: '#64748b' }} /> }} />
                    </Box>

                    <Divider sx={{ my: 2 }} />
                    <Typography sx={sectionTitleSx}><DescriptionOutlinedIcon fontSize="small" /> Description and evidence <Typography component="span" variant="caption" color="text.secondary" sx={{ fontWeight: 400 }}>Optional</Typography></Typography>
                    <TextField fullWidth multiline minRows={2} maxRows={5} label="What is happening? (optional)" name="description" value={form.description} onChange={handleFormChange} sx={inputSx} inputProps={{ maxLength: 1000 }} />
                    <Paper variant="outlined" sx={{ p: 1.5, mt: 1.5, borderColor: '#cbd5e1', borderRadius: '8px' }}>
                      <Typography variant="body2" sx={{ color: '#334155', mb: 1 }}>Photos, video, and documents (optional)</Typography>
                      <FileUploadDropzone value={attachments} onChange={setAttachments} maxFiles={5} maxSizeMB={5} />
                    </Paper>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 2 }}>
                      <Button type="submit" variant="contained" disabled={loading} startIcon={loading ? <CircularProgress size={17} color="inherit" /> : <SendIcon />} sx={{ flex: 1, bgcolor: '#17365d', py: 1, textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: '#102a4c' } }}>
                        {loading ? 'Submitting report…' : 'Submit report'}
                      </Button>
                      <Button type="button" variant="outlined" disabled={loading} onClick={resetForm} startIcon={<RestartAltIcon />} sx={{ borderColor: '#94a3b8', color: '#17365d', textTransform: 'none' }}>Reset</Button>
                    </Stack>
                  </Box>
                </CardContent>
              </Card>

              <Card variant="outlined" sx={{ borderColor: '#cbd5e1', borderRadius: '10px', position: { md: 'sticky' }, top: { md: 16 } }}>
                <CardContent sx={{ p: 1.5 }}>
                  <Typography sx={{ ...sectionTitleSx, mb: 1 }}><LocationOnIcon fontSize="small" /> Incident location</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                    {locationConfirmed ? 'The red marker shows the confirmed incident location.' : 'Choose GPS or an address result. Adjust the coordinates on the left and confirm to update the marker.'}
                  </Typography>
                  <LiveMap
                    key={mapRevision}
                    locations={mapLocation}
                    center={mapCenter}
                    zoom={mapLocation.length ? 13 : 5}
                    height="min(58vh, 520px)"
                    clusterEnabled={false}
                  />
                  {!mapLocation.length && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>The map will show a marker after you select or capture the incident location.</Typography>}
                  {locationConfirmed && <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#15803d', fontWeight: 650 }}>Location ready for submission</Typography>}
                </CardContent>
              </Card>
            </Box>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mt: 2, flexWrap: 'wrap' }}>
            <Typography variant="caption" color="text.secondary">Emergency helpline: <strong>112</strong> · National disaster helpline: <strong>1078</strong></Typography>
            <Typography variant="caption" color="text.secondary">Public reporting service · No login required</Typography>
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  )
}