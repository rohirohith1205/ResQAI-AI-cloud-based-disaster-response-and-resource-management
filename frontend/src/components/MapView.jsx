import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const markerColors = {
  red: '#ff4444',
  orange: '#ff8800',
  yellow: '#ffbb33',
  green: '#00C851',
  blue: '#33b5e5',
  gray: '#888',
  purple: '#aa66cc',
}

function createColoredIcon(color) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${color};width:24px;height:24px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:12px;color:white;font-weight:bold"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  })
}

function FitBounds({ bounds, enabled }) {
  const map = useMap()
  const lastFitKey = useRef('')
  const boundsKey = bounds?.isValid() ? bounds.toBBoxString() : ''
  useEffect(() => {
    if (!enabled || !bounds || !boundsKey) return
    const size = map.getSize()
    const fitKey = `${boundsKey}:${size.x}:${size.y}`
    if (fitKey === lastFitKey.current) return
    lastFitKey.current = fitKey
    map.fitBounds(bounds, { padding: [40, 40] })
  }, [enabled, map, boundsKey])
  return null
}

const DEFAULT_CENTER = [20.5937, 78.9629]

function MapUpdater({ center, zoom, disabled }) {
  const map = useMap()
  const lastView = useRef('')
  const lat = Array.isArray(center) ? Number(center[0]) : NaN
  const lng = Array.isArray(center) ? Number(center[1]) : NaN
  const viewKey = Number.isFinite(lat) && Number.isFinite(lng) ? `${lat}:${lng}:${zoom ?? ''}` : ''
  useEffect(() => {
    if (disabled || !viewKey || viewKey === lastView.current) return
    lastView.current = viewKey
    map.setView([lat, lng], zoom || map.getZoom(), { animate: true })
  }, [disabled, viewKey, lat, lng, zoom, map])
  return null
}

function InvalidateMapSize() {
  const map = useMap()

  useEffect(() => {
    const invalidate = () => map.invalidateSize({ pan: false, debounceMoveend: true })
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', invalidate)
      return () => window.removeEventListener('resize', invalidate)
    }

    const observer = new ResizeObserver(invalidate)
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])

  return null
}

/**
 * Leaflet/OpenStreetMap map. Keeps the original props (`locations`, `center`,
 * `zoom`, `height`, `mapType`) for full backward compatibility and adds:
 *  - `routes`: array of { points: [[lat,lng],...], color, weight, dashArray }
 *    rendered as coloured route polylines (optionally highlight one).
 *  - `fitToRoutes`: auto-zoom the map to fit markers + routes.
 */
export default function MapView({ locations = [], center = DEFAULT_CENTER, zoom = 5, height = '400px', mapType = 'street', routes = [], fitToRoutes = false }) {
  const tileUrl = mapType === 'satellite'
    ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    : mapType === 'terrain'
    ? 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'

  const attribution = mapType === 'satellite'
    ? '&copy; Esri'
    : mapType === 'terrain'
    ? '&copy; OpenTopoMap'
    : '&copy; OpenStreetMap contributors'

  const validLocations = locations.filter(
    l => l && l.latitude != null && l.longitude != null && !isNaN(Number(l.latitude)) && !isNaN(Number(l.longitude))
  )

  const allPoints = [
    ...validLocations.map(l => [Number(l.latitude), Number(l.longitude)]),
    ...routes.flatMap(r => r.points || []),
  ]

  const bounds = allPoints.length > 0
    ? L.latLngBounds(allPoints.map(p => [p[0], p[1]]))
    : null

  return (
    <div style={{ height, width: '100%', borderRadius: '12px', overflow: 'hidden' }}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={true} zoomControl={true} style={{ height: '100%', width: '100%' }} key={mapType}>
        <InvalidateMapSize />
        <MapUpdater center={center} zoom={zoom} disabled={Boolean(fitToRoutes && bounds)} />
        <TileLayer url={tileUrl} attribution={attribution} />
        <FitBounds bounds={bounds} enabled={fitToRoutes} />
        {routes.map((route, ri) => (
          <Polyline
            key={route.key || `${ri}-${(route.points || []).length}`}
            positions={(route.points || []).map(([lat, lng]) => [Number(lat), Number(lng)])}
            pathOptions={{
              color: route.color || '#1976d2',
              weight: route.selected ? (route.weight || 6) : (route.weight || 3),
              opacity: route.selected ? 1 : 0.65,
              dashArray: route.dashArray,
              lineJoin: 'round',
            }}
          >
            {route.popup && (
              <Popup>
                <div style={{ minWidth: '150px' }}>
                  <strong>{route.popup.title}</strong><br />
                  <span style={{ fontSize: '0.85rem', color: '#666' }}>{route.popup.body}</span>
                </div>
              </Popup>
            )}
          </Polyline>
        ))}
        {validLocations.map((loc, idx) => {
          const color = markerColors[loc.markerColor] || markerColors.blue
          return (
            <Marker key={`${loc.entityType}-${loc.entityId || idx}`} position={[Number(loc.latitude), Number(loc.longitude)]} icon={createColoredIcon(color)}>
              <Popup>
                <div style={{ minWidth: '150px' }}>
                  <strong>{loc.name || loc.entityType}</strong><br />
                  <span style={{ fontSize: '0.85rem', color: '#666' }}>{loc.entityType}</span><br />
                  {loc.status && <><span style={{ fontSize: '0.85rem' }}>Status: {loc.status}</span><br /></>}
                  <span style={{ fontSize: '0.85rem' }}>Lat: {loc.latitude?.toFixed(4)}, Lng: {loc.longitude?.toFixed(4)}</span>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
