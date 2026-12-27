import { useEffect, useRef, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Box, Button, CircularProgress, Paper, TextField, Typography
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import LocationOnIcon from '@mui/icons-material/LocationOn'

const DEFAULT_CENTER = [20.5937, 78.9629]
const DEFAULT_ZOOM = 5
const SELECTED_ZOOM = 14

function formatFeatureAddress(properties = {}) {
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

export function hasValidCoordinates(latitude, longitude) {
  if (latitude === '' || latitude == null || longitude === '' || longitude == null) return false
  const lat = Number(latitude)
  const lng = Number(longitude)
  return Number.isFinite(lat) && Number.isFinite(lng)
    && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
    && !(lat === 0 && lng === 0)
}

function InvalidateDialogMapSize() {
  const map = useMap()
  useEffect(() => {
    const invalidate = () => map.invalidateSize({ pan: false })
    const timer = window.setTimeout(invalidate, 150)
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', invalidate)
      return () => {
        window.clearTimeout(timer)
        window.removeEventListener('resize', invalidate)
      }
    }
    const observer = new ResizeObserver(invalidate)
    observer.observe(map.getContainer())
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [map])
  return null
}

function MapViewportSync({ latitude, longitude }) {
  const map = useMap()
  const lastKey = useRef('')

  useEffect(() => {
    if (!hasValidCoordinates(latitude, longitude)) {
      if (lastKey.current !== 'default') {
        lastKey.current = 'default'
        map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: false })
      }
      return
    }
    const lat = Number(latitude)
    const lng = Number(longitude)
    const key = `${lat.toFixed(6)},${lng.toFixed(6)}`
    if (key === lastKey.current) return
    lastKey.current = key
    const targetZoom = Math.max(map.getZoom(), SELECTED_ZOOM)
    map.setView([lat, lng], targetZoom, { animate: true })
  }, [latitude, longitude, map])

  return null
}

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng)
    }
  })
  return null
}

/**
 * Combined address search + interactive Leaflet map with click-to-place and
 * draggable marker, automatic coordinate population, reverse geocoding, and
 * manual address editing.
 */
export default function LocationPickerMap({
  address = '',
  latitude = '',
  longitude = '',
  onChange,
  error = '',
  height = '260px',
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [reversing, setReversing] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const searchSeq = useRef(0)
  const reverseSeq = useRef(0)

  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (trimmed.length < 3) {
      setSuggestions([])
      setSearching(false)
      return undefined
    }

    const controller = new AbortController()
    const seq = ++searchSeq.current
    const timer = window.setTimeout(async () => {
      setSearching(true)
      setLookupError('')
      try {
        const res = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=5&lang=en`,
          { signal: controller.signal }
        )
        if (!res.ok) throw new Error('Address search unavailable')
        const data = await res.json()
        if (seq === searchSeq.current) {
          setSuggestions(data.features || [])
        }
      } catch (err) {
        if (err.name !== 'AbortError' && seq === searchSeq.current) {
          setSuggestions([])
          setLookupError('Address search is temporarily unavailable. Click the map to place a pin.')
        }
      } finally {
        if (seq === searchSeq.current) setSearching(false)
      }
    }, 450)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [searchQuery])

  const updateWithReverseGeocode = async (latNum, lngNum) => {
    const lat = Number(latNum).toFixed(6)
    const lng = Number(lngNum).toFixed(6)
    onChange({ latitude: lat, longitude: lng })

    const seq = ++reverseSeq.current
    setReversing(true)
    setLookupError('')
    try {
      const res = await fetch(
        `https://photon.komoot.io/reverse?lon=${lng}&lat=${lat}&lang=en`
      )
      if (!res.ok) throw new Error('Reverse geocoding unavailable')
      const data = await res.json()
      if (seq === reverseSeq.current) {
        const resolved = data.features?.[0]
          ? formatFeatureAddress(data.features[0].properties)
          : ''
        onChange({
          latitude: lat,
          longitude: lng,
          address: resolved || `Coordinates ${lat}, ${lng}`,
        })
      }
    } catch {
      if (seq === reverseSeq.current) {
        onChange({
          latitude: lat,
          longitude: lng,
          address: address?.trim() ? address : `Coordinates ${lat}, ${lng}`,
        })
      }
    } finally {
      if (seq === reverseSeq.current) setReversing(false)
    }
  }

  const handleSelectSuggestion = (feature) => {
    searchSeq.current += 1
    const [lngNum, latNum] = feature.geometry.coordinates
    const label = formatFeatureAddress(feature.properties) || feature.properties?.name || ''
    setSuggestions([])
    setSearchQuery('')
    setLookupError('')
    onChange({
      address: label,
      latitude: Number(latNum).toFixed(6),
      longitude: Number(lngNum).toFixed(6),
    })
  }

  const valid = hasValidCoordinates(latitude, longitude)
  const initialCenter = valid ? [Number(latitude), Number(longitude)] : DEFAULT_CENTER
  const initialZoom = valid ? SELECTED_ZOOM : DEFAULT_ZOOM

  return (
    <Box sx={{ gridColumn: { sm: '1 / -1' }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ position: 'relative' }}>
        <TextField
          fullWidth
          size="small"
          label="Search location (area, city, landmark)"
          placeholder="Type at least 3 characters to search..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
            endAdornment: searching ? <CircularProgress size={16} /> : null,
          }}
        />
        {suggestions.length > 0 && (
          <Paper
            variant="outlined"
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              zIndex: 1300,
              mt: 0.5,
              maxHeight: 200,
              overflowY: 'auto',
            }}
          >
            {suggestions.map((feature, idx) => {
              const label = formatFeatureAddress(feature.properties) || feature.properties?.name || 'Location'
              return (
                <Button
                  key={`${label}-${idx}`}
                  fullWidth
                  onClick={() => handleSelectSuggestion(feature)}
                  sx={{
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    textTransform: 'none',
                    px: 1.5,
                    py: 0.9,
                    borderRadius: 0,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <LocationOnIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary', flexShrink: 0 }} />
                  <Typography variant="body2">{label}</Typography>
                </Button>
              )
            })}
          </Paper>
        )}
      </Box>

      <Box sx={{ height, width: '100%', borderRadius: 1.5, overflow: 'hidden', border: '1px solid', borderColor: error ? 'error.main' : 'divider' }}>
        <MapContainer
          center={initialCenter}
          zoom={initialZoom}
          scrollWheelZoom={true}
          zoomControl={true}
          style={{ height: '100%', width: '100%' }}
        >
          <InvalidateDialogMapSize />
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          <MapViewportSync latitude={latitude} longitude={longitude} />
          <MapClickHandler onPick={updateWithReverseGeocode} />
          {valid && (
            <Marker
              position={[Number(latitude), Number(longitude)]}
              draggable={true}
              eventHandlers={{
                dragend(event) {
                  const pos = event.target.getLatLng()
                  updateWithReverseGeocode(pos.lat, pos.lng)
                }
              }}
            />
          )}
        </MapContainer>
      </Box>

      <Typography variant="caption" color="text.secondary">
        Click anywhere on the map to place a pin, or drag the marker to fine-tune the facility location.
        {reversing && ' Resolving address…'}
      </Typography>
      {lookupError && <Typography variant="caption" color="warning.main">{lookupError}</Typography>}
      {error && <Typography variant="caption" color="error">{error}</Typography>}

      <TextField
        fullWidth
        size="small"
        required
        label="Address"
        placeholder="Selected or manually edited facility address"
        value={address}
        onChange={e => onChange({ address: e.target.value })}
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
        <TextField
          fullWidth
          size="small"
          required
          label="Latitude"
          type="number"
          placeholder="Select on map"
          inputProps={{ step: 'any', min: -90, max: 90 }}
          value={latitude}
          onChange={e => onChange({ latitude: e.target.value })}
        />
        <TextField
          fullWidth
          size="small"
          required
          label="Longitude"
          type="number"
          placeholder="Select on map"
          inputProps={{ step: 'any', min: -180, max: 180 }}
          value={longitude}
          onChange={e => onChange({ longitude: e.target.value })}
        />
      </Box>
    </Box>
  )
}
