import React, { useState } from 'react'
import { Badge } from '../common/UIComponents'

export function DisasterMap({
  large = false,
  selected = true,
  activeIncident = null,
  onSelectIncident = null,
  onAction = null
}) {
  const [zoomLevel, setZoomLevel] = useState(1)
  const [selectedMarker, setSelectedMarker] = useState(activeIncident || {
    id: 'INC-2841',
    type: 'Urban Flood',
    location: 'Bellandur Lake Road',
    severity: 'CRITICAL',
    affected: '124 people',
    area: '1.8 km affected'
  })

  const markers = [
    { id: 'INC-2841', type: 'Urban Flood', location: 'Bellandur Lake Road', severity: 'CRITICAL', affected: '124 people', area: '1.8 km affected', class: 'critical m1', label: '!' },
    { id: 'INC-2839', type: 'Building Fire', location: 'Peenya Industrial Area', severity: 'HIGH', affected: '45 people', area: 'Industrial sector', class: 'fire m2', label: 'F' },
    { id: 'TEAM-01', type: 'Rescue Team Alpha', location: 'HAL Airport Road', severity: 'EN ROUTE', affected: '6 Responders', area: 'ETA 12 min', class: 'team m3', label: 'R2' },
    { id: 'HOSP-01', type: 'Sakra World Hospital', location: 'Outer Ring Road', severity: 'AVAILABLE', affected: '46 beds open', area: 'Emergency/ICU', class: 'hospital m4', label: 'H' },
    { id: 'SHEL-01', type: 'HSR Community Shelter', location: 'HSR Sector 2', severity: 'OPERATIONAL', affected: '184 spaces', area: '61% capacity', class: 'shelter m5', label: 'S' }
  ]

  const handleMarkerClick = (m) => {
    setSelectedMarker(m)
    if (onSelectIncident) onSelectIncident(m)
  }

  return (
    <div className={`map-canvas ${large ? 'large' : ''}`} style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center', transition: 'transform 0.2s ease' }}>
      {/* Handcrafted vector road & terrain layers from UI Design */}
      <div className="road r1" />
      <div className="road r2" />
      <div className="road r3" />
      <div className="road r4" />
      <div className="water" />

      {/* City Landmarks */}
      <span className="map-label l1">Bellandur</span>
      <span className="map-label l2">HSR Layout</span>
      <span className="map-label l3">Koramangala</span>

      {/* Dispatched Routes */}
      <div className="route-line" />
      <div className="route-line alt" />

      {/* Interactive Markers */}
      {markers.map((m) => (
        <span
          key={m.id}
          className={`marker ${m.class}`}
          onClick={() => handleMarkerClick(m)}
          style={{ cursor: 'pointer', zIndex: 10 }}
          title={`${m.type} - ${m.location}`}
        >
          {m.label}
        </span>
      ))}

      {/* Popover Card */}
      {selected && selectedMarker && (
        <div className="map-popover">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
            <Badge tone={selectedMarker.severity === 'CRITICAL' ? 'danger' : selectedMarker.severity === 'HIGH' ? 'warning' : 'success'}>
              {selectedMarker.severity}
            </Badge>
            <span style={{ fontSize: '7px', color: 'var(--muted)' }}>{selectedMarker.id}</span>
          </div>
          <strong>{selectedMarker.type}</strong>
          <span>{selectedMarker.location}</span>
          <small>{selectedMarker.area} • {selectedMarker.affected}</small>
          {onAction && (
            <button
              className="text-btn"
              style={{ textAlign: 'left', marginTop: '4px' }}
              onClick={() => onAction(selectedMarker)}
            >
              Coordinate Incident →
            </button>
          )}
        </div>
      )}

      {/* Zoom Controls */}
      <div className="map-zoom">
        <button onClick={() => setZoomLevel((z) => Math.min(z + 0.15, 1.4))}>+</button>
        <button onClick={() => setZoomLevel((z) => Math.max(z - 0.15, 0.85))}>−</button>
      </div>

      <span className="simulated">LIVE GPS & SATELLITE TELEMETRY</span>
    </div>
  )
}
