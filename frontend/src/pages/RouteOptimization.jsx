import React, { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import AppLayout from "../components/layout/AppLayout"
import LiveMap from "../components/LiveMap"
import {
  disasterApi,
  missionApi,
  rescueTeamApi,
  hospitalApi,
  shelterApi,
  routeApi
} from "../services/api"
import toast from "react-hot-toast"
import "./RouteOptimization.css"

const DEFAULT_RADIUS_KM = 50

function hasCoordinates(item) {
  const latitude = Number(item?.latitude)
  const longitude = Number(item?.longitude)
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
    && !(latitude === 0 && longitude === 0)
}

function distanceKm(from, to) {
  if (!hasCoordinates(from) || !hasCoordinates(to)) return null
  const radians = value => value * Math.PI / 180
  const latDelta = radians(Number(to.latitude) - Number(from.latitude))
  const lngDelta = radians(Number(to.longitude) - Number(from.longitude))
  const a = Math.sin(latDelta / 2) ** 2
    + Math.cos(radians(Number(from.latitude))) * Math.cos(radians(Number(to.latitude))) * Math.sin(lngDelta / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function getRows(response) {
  const data = response?.data
  return Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : []
}

async function loadAllIncidents() {
  const first = await disasterApi.getAll({ page: 0, size: 100, sortBy: "date", sortDir: "desc" })
  if (Array.isArray(first.data)) return first.data
  const page = first.data || {}
  const remaining = Array.from({ length: Math.max(0, (page.totalPages || 1) - 1) }, (_, index) => index + 1)
  const pages = await Promise.all(remaining.map(number => disasterApi.getAll({
    page: number, size: page.size || 100, sortBy: "date", sortDir: "desc"
  })))
  return [...(page.content || []), ...pages.flatMap(getRows)]
}

function routeOptions(routeData) {
  if (routeData?.alternatives?.length) return routeData.alternatives
  return routeData?.selectedRoute ? [routeData.selectedRoute] : []
}

function chosenRoute(routeData, index) {
  const options = routeOptions(routeData)
  return options[index] || options[0] || null
}

function routeGeometry(routeData, option) {
  return option?.geometry?.length ? option.geometry : routeData?.route || []
}

function routeDistance(routeData, option) {
  return Number(option?.distanceKm ?? routeData?.totalDistanceKm ?? routeData?.totalDistance ?? 0)
}

function routeEta(routeData, option) {
  return Number(option?.trafficTimeMinutes ?? option?.timeMinutes ?? routeData?.totalTimeMinutes ?? routeData?.estimatedTime ?? 0)
}

function formatTime(value) {
  if (!value || !Number.isFinite(new Date(value).getTime())) return "Reported time unavailable"
  return new Date(value).toLocaleString()
}

function hospitalCapability(item) {
  const capabilities = []
  if (Number(item.icuBeds) > 0) capabilities.push(`${item.icuBeds} ICU beds`)
  if (Number(item.doctorsAvailable) > 0) capabilities.push(`${item.doctorsAvailable} doctors`)
  if (item.bloodBank) capabilities.push("blood bank")
  return capabilities.length ? capabilities.join(" · ") : item.emergencyCapability || "General emergency facility"
}

function availableBeds(item) {
  return Number(item.availableBeds ?? item.availableBedCount ?? 0)
}

function remainingShelterCapacity(item) {
  return Math.max(0, Number(item.capacity || 0) - Number(item.occupancy || 0))
}

export default function RouteOptimization() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedIncidentId = searchParams.get("incidentId") || ""
  const [incidents, setIncidents] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [shelters, setShelters] = useState([])
  const [rescueTeams, setRescueTeams] = useState([])
  const [incidentMissions, setIncidentMissions] = useState([])
  const [selectedTeamId, setSelectedTeamId] = useState("")
  const [loadState, setLoadState] = useState({ loading: true, errors: {} })
  const [selectedIncidentId, setSelectedIncidentId] = useState("")
  const [incidentSearch, setIncidentSearch] = useState("")
  const [destinationCategory, setDestinationCategory] = useState("HOSPITAL") // "HOSPITAL" | "SHELTER"
  const [selectedDestinationKey, setSelectedDestinationKey] = useState("")
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM)
  const [routeData, setRouteData] = useState(null)
  const [routeChoice, setRouteChoice] = useState(0)
  const [routeLoading, setRouteLoading] = useState(false)
  const [routeError, setRouteError] = useState("")
  const [routeRefresh, setRouteRefresh] = useState(0)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [confirmedMission, setConfirmedMission] = useState(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function loadContext() {
      const requests = await Promise.allSettled([
        loadAllIncidents(), hospitalApi.getAll(), shelterApi.getAll(), rescueTeamApi.getAll()
      ])
      if (cancelled) return
      const labels = ["Incidents", "Hospitals", "Shelters", "Rescue Teams"]
      const errors = {}
      requests.forEach((result, index) => {
        if (result.status === "rejected") errors[labels[index]] = `${labels[index]} could not be loaded.`
      })
      const data = requests.map(result => result.status === "fulfilled" ? result.value : null)
      const incidentRows = Array.isArray(data[0]) ? data[0] : []
      const activeIncidents = incidentRows.filter(item => String(item.status || "").toUpperCase() !== "RESOLVED")
      setIncidents(activeIncidents)
      setHospitals(data[1] ? getRows(data[1]) : [])
      setShelters(data[2] ? getRows(data[2]) : [])
      setRescueTeams(data[3] ? getRows(data[3]) : [])
      const selectedIncident = activeIncidents.find(item => String(item.id) === String(requestedIncidentId)) || activeIncidents[0]
      setSelectedIncidentId(selectedIncident ? String(selectedIncident.id) : "")
      setLoadState({ loading: false, errors })
    }
    loadContext().catch(() => {
      if (!cancelled) setLoadState({ loading: false, errors: { page: "Route planning data could not be loaded." } })
    })
    return () => { cancelled = true }
  }, [requestedIncidentId])

  // Query existing missions for the selected incident
  useEffect(() => {
    let cancelled = false
    if (!selectedIncidentId) {
      setIncidentMissions([])
      return () => { cancelled = true }
    }
    missionApi.getByDisaster(selectedIncidentId)
      .then(res => {
        if (!cancelled) {
          const list = Array.isArray(res?.data) ? res.data : []
          setIncidentMissions(list)
        }
      })
      .catch(err => {
        console.warn("Could not load missions for disaster:", err)
        if (!cancelled) setIncidentMissions([])
      })
    return () => { cancelled = true }
  }, [selectedIncidentId])

  const disaster = incidents.find(item => String(item.id) === String(selectedIncidentId)) || null
  const incidentOptions = useMemo(() => incidents.filter(item => {
    const query = incidentSearch.trim().toLowerCase()
    return !query || [item.id, item.reportId, item.disasterType, item.location, item.severity, item.status]
      .some(value => String(value || "").toLowerCase().includes(query))
  }), [incidents, incidentSearch])

  // Ranked nearby hospitals
  const allHospitalRecords = useMemo(() => {
    if (!disaster || !hasCoordinates(disaster)) return []
    return hospitals.filter(hasCoordinates).map(item => ({
      ...item,
      destinationKey: `hospital-${item.id}`,
      destinationType: "HOSPITAL",
      distanceKm: distanceKm(disaster, item)
    }))
      .filter(item => item.distanceKm != null && item.distanceKm <= radiusKm)
      .sort((left, right) => {
        const leftEmergency = (Number(left.icuBeds) > 0 ? 3 : 0) + (Number(left.doctorsAvailable) > 0 ? 2 : 0) + (left.bloodBank ? 1 : 0)
        const rightEmergency = (Number(right.icuBeds) > 0 ? 3 : 0) + (Number(right.doctorsAvailable) > 0 ? 2 : 0) + (right.bloodBank ? 1 : 0)
        return rightEmergency - leftEmergency || availableBeds(right) - availableBeds(left) || left.distanceKm - right.distanceKm
      })
  }, [disaster, hospitals, radiusKm])

  // Ranked nearby shelters
  const allShelterRecords = useMemo(() => {
    if (!disaster || !hasCoordinates(disaster)) return []
    return shelters.filter(hasCoordinates).map(item => ({
      ...item,
      destinationKey: `shelter-${item.id}`,
      destinationType: "SHELTER",
      distanceKm: distanceKm(disaster, item),
      remainingCapacity: remainingShelterCapacity(item)
    }))
      .filter(item => item.distanceKm != null && item.distanceKm <= radiusKm && item.remainingCapacity > 0)
      .sort((left, right) => right.remainingCapacity - left.remainingCapacity || left.distanceKm - right.distanceKm)
  }, [disaster, shelters, radiusKm])

  // Any active or recent mission already handling this incident
  const activeMission = useMemo(() => {
    return incidentMissions.find(m => m.status !== "CANCELLED" && m.status !== "COMPLETED")
      || incidentMissions[0]
      || null
  }, [incidentMissions])

  // Ranked nearby rescue teams (closest first)
  const rankedTeams = useMemo(() => {
    if (!disaster || !rescueTeams.length) return rescueTeams
    return rescueTeams.slice().map(team => ({
      ...team,
      distKm: hasCoordinates(team) && hasCoordinates(disaster) ? distanceKm(disaster, team) : null
    })).sort((a, b) => {
      if (a.distKm != null && b.distKm != null) return a.distKm - b.distKm
      if (a.distKm != null) return -1
      if (b.distKm != null) return 1
      return (a.teamName || "").localeCompare(b.teamName || "")
    })
  }, [disaster, rescueTeams])

  // Sync selectedTeamId: prioritize active mission's team, then closest team
  useEffect(() => {
    if (activeMission?.teamId) {
      setSelectedTeamId(String(activeMission.teamId))
    } else if (rankedTeams.length > 0) {
      setSelectedTeamId(prev => prev || String(rankedTeams[0].id))
    }
  }, [activeMission, rankedTeams])

  const assignedTeam = useMemo(() => {
    return rescueTeams.find(t => String(t.id) === String(selectedTeamId))
      || (activeMission?.teamId ? rescueTeams.find(t => t.id === activeMission.teamId) : null)
      || rankedTeams[0]
      || null
  }, [rescueTeams, selectedTeamId, activeMission, rankedTeams])

  // Active facility list based on user's category choice
  const displayedDestinations = destinationCategory === "HOSPITAL" ? allHospitalRecords : allShelterRecords

  // Selected destination facility
  const selectedDestination = useMemo(() => {
    if (!displayedDestinations.length) return null
    return displayedDestinations.find(item => item.destinationKey === selectedDestinationKey)
      || displayedDestinations[0]
  }, [displayedDestinations, selectedDestinationKey])

  // Sync selected destination key if switching tabs
  useEffect(() => {
    if (displayedDestinations.length > 0) {
      if (!displayedDestinations.some(item => item.destinationKey === selectedDestinationKey)) {
        setSelectedDestinationKey(displayedDestinations[0].destinationKey)
        setRouteChoice(0)
      }
    } else {
      setSelectedDestinationKey("")
    }
  }, [destinationCategory, displayedDestinations, selectedDestinationKey])

  // Calculate route strictly from Incident -> Selected Hospital / Shelter
  const routeCacheRef = useRef(new Map())
  const routeKey = useMemo(() => {
    if (!disaster || !selectedDestination || !hasCoordinates(disaster) || !hasCoordinates(selectedDestination)) return ""
    return `${disaster.id}:${Number(disaster.latitude).toFixed(4)},${Number(disaster.longitude).toFixed(4)}->${selectedDestination.id}:${Number(selectedDestination.latitude).toFixed(4)},${Number(selectedDestination.longitude).toFixed(4)}`
  }, [disaster, selectedDestination])

  useEffect(() => {
    let cancelled = false
    if (!routeKey) {
      setRouteData(null)
      setRouteError("")
      setRouteLoading(false)
      return () => { cancelled = true }
    }

    if (routeRefresh === 0 && routeCacheRef.current.has(routeKey)) {
      setRouteData(routeCacheRef.current.get(routeKey))
      setRouteError("")
      setRouteLoading(false)
      return () => { cancelled = true }
    }

    setRouteLoading(true)
    setRouteError("")

    routeApi.calculate({
      start: { latitude: Number(disaster.latitude), longitude: Number(disaster.longitude) },
      end: { latitude: Number(selectedDestination.latitude), longitude: Number(selectedDestination.longitude) },
      mode: "fastest",
      profile: "driving-car",
      emergencyMode: true,
      avoidRoadClosures: true,
      alternativesCount: 0
    }).then(response => {
      if (!cancelled) {
        const points = response.data?.selectedRoute?.geometry || response.data?.route || []
        if (!points || points.length < 2) {
          throw new Error("Routing provider returned no road coordinates.")
        }
        routeCacheRef.current.set(routeKey, response.data)
        setRouteData(response.data)
      }
    }).catch(error => {
      if (!cancelled) {
        setRouteError(error.response?.data?.message || error.message || "Route calculation failed. Retrying straight-line fallback.")
      }
    }).finally(() => {
      if (!cancelled) setRouteLoading(false)
    })

    return () => { cancelled = true }
  }, [routeKey, disaster, selectedDestination, routeRefresh])

  const responseOptions = routeOptions(routeData)
  const activeRoute = chosenRoute(routeData, routeChoice)
  const routePoints = routeGeometry(routeData, activeRoute)
  const routeDistKm = routeDistance(routeData, activeRoute)
  const routeEtaMin = routeEta(routeData, activeRoute)
  const isFallback = Boolean(routeData?.fallback || routeData?.routeStatus === "FALLBACK")
  const validRoute = routePoints.length > 1 && !routeLoading

  const routeSegments = useMemo(() => {
    if (!routePoints.length) return []
    return [{
      label: `Incident → ${selectedDestination?.name || (destinationCategory === "HOSPITAL" ? "Hospital" : "Shelter")}`,
      points: routePoints,
      color: destinationCategory === "HOSPITAL" ? "#1976d2" : "#2e7d32",
      fallback: isFallback,
      distanceKm: routeDistKm,
      etaMinutes: routeEtaMin,
      provider: routeData?.provider || "OpenRouteService"
    }]
  }, [routePoints, selectedDestination, destinationCategory, isFallback, routeDistKm, routeEtaMin, routeData])

  const mapLocations = useMemo(() => [
    ...(hasCoordinates(disaster) ? [{
      ...disaster,
      entityType: "DISASTER",
      entityId: disaster.id,
      name: `INC-${disaster.id} · ${disaster.disasterType} (Incident)`,
      markerColor: "red",
      markerLabel: "I"
    }] : []),
    ...(selectedDestination && hasCoordinates(selectedDestination) ? [{
      ...selectedDestination,
      entityType: selectedDestination.destinationType,
      entityId: selectedDestination.id,
      name: `${selectedDestination.name} (${selectedDestination.destinationType === "HOSPITAL" ? "Hospital" : "Shelter"})`,
      markerColor: selectedDestination.destinationType === "HOSPITAL" ? "blue" : "green",
      markerLabel: selectedDestination.destinationType === "HOSPITAL" ? "H" : "S"
    }] : [])
  ], [disaster, selectedDestination])

  function selectIncident(value) {
    setSelectedIncidentId(value)
    setSelectedDestinationKey("")
    setRouteChoice(0)
    setConfirmedMission(null)
  }

  function handleDestinationClick(facility) {
    setSelectedDestinationKey(facility.destinationKey)
    setRouteChoice(0)
    setConfirmedMission(null)
  }

  function reviewRoute() {
    if (!disaster) return toast.error("Select an incident first.")
    if (!hasCoordinates(disaster)) return toast.error("The selected incident needs valid coordinates before route planning.")
    if (!selectedDestination) return toast.error("Select a destination facility.")
    if (!validRoute) return toast.error("Wait for route calculation to complete.")
    setShowConfirmation(true)
  }

  async function confirmEvacuationRoute() {
    if (!disaster || !selectedDestination || !routeData) {
      toast.error("Valid incident, destination facility and route are required.")
      setShowConfirmation(false)
      return
    }

    const effectiveTeam = assignedTeam
      || (selectedTeamId ? rescueTeams.find(t => String(t.id) === String(selectedTeamId)) : null)
      || rankedTeams[0]

    if (!effectiveTeam) {
      toast.error("A rescue team must be available to execute the evacuation route.")
      return
    }

    setConfirming(true)
    const dispatchPlan = {
      schemaVersion: 1,
      routeType: "EVACUATION_ROUTE",
      teamId: effectiveTeam.id,
      teamName: effectiveTeam.teamName,
      origin: {
        type: "INCIDENT",
        id: disaster.id,
        name: `INC-${disaster.id} · ${disaster.disasterType}`,
        location: disaster.location || disaster.address,
        latitude: Number(disaster.latitude),
        longitude: Number(disaster.longitude)
      },
      destination: {
        type: destinationCategory,
        id: selectedDestination.id,
        name: selectedDestination.name,
        address: selectedDestination.address,
        latitude: Number(selectedDestination.latitude),
        longitude: Number(selectedDestination.longitude)
      },
      routeDistanceKm: routeDistKm,
      routeEtaMinutes: routeEtaMin,
      routeGeometry: routePoints,
      provider: routeData?.provider || "OpenRouteService"
    }

    const payload = {
      title: `Evacuation Route: INC-${disaster.id} → ${selectedDestination.name}`,
      missionType: "RESCUE",
      description: `Evacuation transport from incident INC-${disaster.id} (${disaster.location || disaster.address}) to ${selectedDestination.name} (${destinationCategory === "HOSPITAL" ? "Hospital" : "Shelter"}). Road distance: ${routeDistKm.toFixed(1)} km, estimated ETA: ${routeEtaMin.toFixed(0)} min.`,
      disasterId: Number(disaster.id),
      teamId: Number(effectiveTeam.id),
      priority: disaster.severity || "HIGH",
      overrideUnavailable: true,
      instructions: `Transport evacuees/casualties from incident INC-${disaster.id} (${incidentLocation}) to ${selectedDestination.name} (${selectedDestination.address || ""}). Road distance: ${routeDistKm.toFixed(1)} km, estimated travel time: ${routeEtaMin.toFixed(0)} min.`,
      dispatchPlan: JSON.stringify(dispatchPlan)
    }

    try {
      let savedMission = null

      // If an active mission exists for this disaster, update it with the evacuation route
      if (activeMission?.id) {
        try {
          const updateResponse = await missionApi.update(activeMission.id, {
            ...payload,
            id: activeMission.id,
            description: `${activeMission.description ? activeMission.description + "\n\n" : ""}[Evacuation Dispatch] Transport to ${selectedDestination.name} (${routeDistKm.toFixed(1)} km, ${routeEtaMin.toFixed(0)} min).`,
            instructions: `${activeMission.instructions ? activeMission.instructions + "\n" : ""}Evacuate to: ${selectedDestination.name} (${selectedDestination.address || ""}).`,
            dispatchPlan: JSON.stringify(dispatchPlan)
          })
          savedMission = updateResponse.data
        } catch (updateErr) {
          console.warn("Could not update existing mission, creating new evacuation mission:", updateErr)
        }
      }

      // If no active mission existed, or if update failed, create a new mission
      if (!savedMission) {
        const createResponse = await missionApi.create(payload)
        savedMission = createResponse.data
      }

      // Mark the disaster status as RESOLVED in the backend
      try {
        await disasterApi.updateStatus(disaster.id, {
          status: "RESOLVED",
          comment: `Evacuation route to ${selectedDestination.name} (${destinationCategory === "HOSPITAL" ? "Hospital" : "Shelter"}) confirmed. Incident marked as RESOLVED.`
        })
      } catch (disasterErr) {
        console.warn("Could not mark disaster as RESOLVED:", disasterErr)
      }

      // Complete the mission in the backend
      if (savedMission?.id) {
        try {
          await missionApi.updateStatus(savedMission.id, "COMPLETED")
        } catch (mErr) {
          console.warn("Could not mark mission COMPLETED:", mErr)
        }
      }

      setConfirmedMission(savedMission)
      setShowConfirmation(false)
      toast.success(`Evacuation route confirmed. Incident INC-${disaster.id} marked as RESOLVED.`)

      // Remove the resolved incident from route planning list and select the next unresolved one
      setIncidents(prev => {
        const remaining = prev.filter(item => String(item.id) !== String(disaster.id))
        const next = remaining[0] || null
        setSelectedIncidentId(next ? String(next.id) : "")
        return remaining
      })
      setSelectedDestinationKey("")
      setRouteData(null)
    } catch (error) {
      const errorMsg = error.response?.data?.error
        || error.response?.data?.message
        || (typeof error.response?.data === "string" ? error.response.data : null)
        || error.message
        || "Evacuation route could not be confirmed."
      toast.error(errorMsg)
    } finally {
      setConfirming(false)
    }
  }

  const incidentLocation = disaster?.location || disaster?.address || "Location not reported"

  return (
    <AppLayout title="Route Planning" subtitle="Plan and optimize post-incident evacuation routes to nearby hospitals and shelters">
      {confirmedMission && (
        <div className="toast route-confirmed" role="status">
          <span>✓</span>
          <div>
            <strong>Evacuation route confirmed</strong>
            <p>Mission {confirmedMission.missionCode} · {selectedDestination?.name} · {routeDistKm.toFixed(1)} km ({routeEtaMin.toFixed(0)} min)</p>
          </div>
          <button type="button" onClick={() => setConfirmedMission(null)}>×</button>
        </div>
      )}

      <div className="workflow route-flow">
        <span className={disaster ? "done" : "active"}>{disaster ? "✓" : "1"} <b>Incident</b></span><i />
        <span className={destinationCategory ? "done" : "active"}>2 <b>Facility Type</b></span><i />
        <span className={selectedDestination ? "done" : "active"}>{selectedDestination ? "✓" : "3"} <b>Select Destination</b></span><i />
        <span className={validRoute ? "done" : selectedDestination ? "active" : ""}>{validRoute ? "✓" : "4"} <b>Route & ETA</b></span><i />
        <span className={confirmedMission ? "done" : validRoute ? "active" : ""}>{confirmedMission ? "✓" : "5"} <b>Confirm</b></span>
      </div>

      {Object.values(loadState.errors).map(error => (
        <div className="warning-box route-load-error" key={error}><b>!</b><span>{error}</span></div>
      ))}

      {/* Incident Selector */}
      <section className="card route-incident-selector">
        <div className="card-title">
          <div>
            <h2>Select incident (route origin)</h2>
            <p>Rescue teams already at this incident require onward routing to emergency facilities.</p>
          </div>
        </div>
        <div className="route-incident-controls">
          <label className="search">
            <span className="icon" aria-hidden="true">⌕</span>
            <input
              value={incidentSearch}
              onChange={event => setIncidentSearch(event.target.value)}
              placeholder="Search incident ID, type, location or status"
            />
          </label>
          <select
            aria-label="Select incident"
            value={selectedIncidentId}
            onChange={event => selectIncident(event.target.value)}
            disabled={loadState.loading || incidents.length === 0}
          >
            <option value="">{incidents.length === 0 ? "No active incidents requiring evacuation" : "Select an incident"}</option>
            {incidentOptions.map(item => (
              <option key={item.id} value={item.id}>
                INC-{item.id} · {item.disasterType} · {item.location || item.address || "Location unavailable"} ({item.severity || "Unrated"})
              </option>
            ))}
          </select>
        </div>
        {incidents.length === 0 && !loadState.loading && (
          <div className="empty-state" style={{ margin: "14px 16px" }}>
            All reported disaster incidents have been resolved. There are currently no active incidents requiring evacuation routing.
          </div>
        )}
        {disaster && (
          <div className="route-incident-facts">
            <div><small>DISASTER TYPE</small><strong>{disaster.disasterType || "Not reported"}</strong></div>
            <div><small>LOCATION</small><strong>{incidentLocation}</strong></div>
            <div><small>STATUS</small><strong>{disaster.status?.replaceAll("_", " ") || "Not reported"}</strong></div>
            <div><small>COORDINATES</small><strong>{hasCoordinates(disaster) ? `${Number(disaster.latitude).toFixed(5)}, ${Number(disaster.longitude).toFixed(5)}` : "Missing or invalid"}</strong></div>
            <div>
              <small>RESPONDING TEAM</small>
              <strong>
                {assignedTeam?.teamName || "Locating team…"}
                {activeMission ? ` (${activeMission.missionCode})` : ""}
              </strong>
            </div>
          </div>
        )}
        {disaster && rankedTeams.length > 0 && (
          <div className="route-team-bar">
            <label className="route-team-select-label">
              <span>🚒 Responding Team at Incident:</span>
              <select
                value={selectedTeamId}
                onChange={event => setSelectedTeamId(event.target.value)}
                aria-label="Select rescue team executing evacuation route"
              >
                {rankedTeams.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.teamName} {item.distKm != null ? `(${item.distKm.toFixed(1)} km)` : ""} {activeMission?.teamId === item.id ? "— Currently Assigned" : ""}
                  </option>
                ))}
              </select>
            </label>
            {activeMission && (
              <span className="badge success">Active Mission {activeMission.missionCode}</span>
            )}
          </div>
        )}
      </section>

      {/* Main Two-Column Evacuation Layout */}
      {disaster && (
        <div className="route-planning-grid">
          {/* Left Column: Destination Facilities */}
          <div className="route-facilities-column">
            <section className="card route-destination-card">
              <div className="card-title">
                <div>
                  <h2>Evacuation Destination</h2>
                  <p>Choose facility type to rank nearby coordinate-verified options from the incident.</p>
                </div>
              </div>

              {/* Destination Category Toggle: Hospital vs Shelter */}
              <div className="route-category-tabs">
                <button
                  type="button"
                  className={`route-tab-btn ${destinationCategory === "HOSPITAL" ? "active" : ""}`}
                  onClick={() => {
                    setDestinationCategory("HOSPITAL")
                    setRouteChoice(0)
                  }}
                >
                  <span className="tab-icon">🏥</span>
                  <strong>Nearby Hospitals</strong>
                  <span className="tab-count">{allHospitalRecords.length}</span>
                </button>

                <button
                  type="button"
                  className={`route-tab-btn ${destinationCategory === "SHELTER" ? "active" : ""}`}
                  onClick={() => {
                    setDestinationCategory("SHELTER")
                    setRouteChoice(0)
                  }}
                >
                  <span className="tab-icon">🏕️</span>
                  <strong>Nearby Shelters</strong>
                  <span className="tab-count">{allShelterRecords.length}</span>
                </button>
              </div>

              {/* Search Radius Filter */}
              <div className="route-radius-bar">
                <label className="route-radius-control">
                  Search radius:
                  <input
                    type="number"
                    min="1"
                    max="500"
                    step="5"
                    value={radiusKm}
                    onChange={event => setRadiusKm(Math.max(1, Math.min(500, Number(event.target.value) || 1)))}
                  />
                  km from incident
                </label>
                <small className="route-radius-note">Showing facilities within {radiusKm} km</small>
              </div>

              {/* Facility Cards List */}
              <div className="route-facility-list">
                {displayedDestinations.length === 0 && (
                  <div className="empty-state">
                    No {destinationCategory === "HOSPITAL" ? "hospitals with available beds" : "shelters with available capacity"} found within {radiusKm} km of this incident. Try expanding the search radius.
                  </div>
                )}

                {displayedDestinations.map((facility, index) => {
                  const isSelected = selectedDestination?.destinationKey === facility.destinationKey
                  const isHospital = facility.destinationType === "HOSPITAL"
                  const iconLetter = isHospital ? "H" : "S"
                  const distText = facility.distanceKm != null ? `${facility.distanceKm.toFixed(1)} km` : "Distance unknown"
                  const capacityText = isHospital
                    ? `${availableBeds(facility)} available beds`
                    : `${facility.remainingCapacity} spaces remaining`
                  const extraInfo = isHospital
                    ? hospitalCapability(facility)
                    : [facility.foodAvailable && "Food", facility.waterAvailable && "Water", facility.powerAvailable && "Power"].filter(Boolean).join(" · ") || "Basic shelter"

                  return (
                    <div
                      key={facility.destinationKey}
                      className={`route-facility-card ${isSelected ? "selected" : ""}`}
                      onClick={() => handleDestinationClick(facility)}
                    >
                      <input
                        type="radio"
                        name="facility-destination"
                        checked={isSelected}
                        onChange={() => handleDestinationClick(facility)}
                        aria-label={`Select ${facility.name}`}
                      />
                      <span className={`facility-logo ${isHospital ? "hospital" : "shelter"}`}>
                        {iconLetter}
                      </span>
                      <div className="facility-card-info">
                        <div className="facility-card-header">
                          <h4>{facility.name || `${isHospital ? "Hospital" : "Shelter"} ${facility.id}`}</h4>
                          {index === 0 && <span className="badge success">RECOMMENDED</span>}
                        </div>
                        <p className="facility-card-address">{facility.address || "Address not recorded"}</p>
                        <div className="facility-card-meta">
                          <span className="facility-meta-item strong-distance">{distText} from incident</span>
                          <span className="facility-meta-item">{capacityText}</span>
                        </div>
                        <small className="facility-card-capabilities">{extraInfo}</small>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Calculated Route & Map */}
          <div className="route-map-column">
            <section className="card route-map-display-card">
              <div className="card-title">
                <div>
                  <h2>Evacuation Route & Road Geometry</h2>
                  <p>
                    {selectedDestination
                      ? `Incident (INC-${disaster.id}) → ${selectedDestination.name}`
                      : "Select a facility to calculate route"}
                  </p>
                </div>
                <span className={`badge ${isFallback ? "warning" : validRoute ? "success" : "neutral"}`}>
                  {routeLoading ? "CALCULATING..." : isFallback ? "STRAIGHT-LINE FALLBACK" : validRoute ? "ROAD ROUTE" : "ROUTE REQUIRED"}
                </span>
              </div>

              {/* Live Map Display */}
              <div className="route-map-frame">
                <LiveMap
                  locations={mapLocations}
                  center={hasCoordinates(disaster) ? [Number(disaster.latitude), Number(disaster.longitude)] : [20.5937, 78.9629]}
                  zoom={hasCoordinates(disaster) ? 12 : 5}
                  height="380px"
                  clusterEnabled={false}
                  routeSegments={routeSegments}
                  selectedLocationId={disaster ? `DISASTER-${disaster.id}` : null}
                />
                {routeLoading && <div className="route-loading-overlay">Calculating provider road route…</div>}
              </div>

              {/* Route Metric Summary */}
              {routeError && <div className="warning-box"><b>!</b><span>{routeError}</span></div>}

              <div className="route-metric-summary-bar">
                <div className="route-metric-item">
                  <small>ORIGIN (INCIDENT)</small>
                  <strong>INC-{disaster.id} ({disaster.disasterType})</strong>
                </div>
                <div className="route-metric-item">
                  <small>ROAD DISTANCE</small>
                  <strong>{validRoute ? `${routeDistKm.toFixed(1)} km` : "Calculating…"}</strong>
                </div>
                <div className="route-metric-item">
                  <small>EST. TRAVEL TIME</small>
                  <strong>{validRoute ? `${routeEtaMin.toFixed(0)} min` : "Calculating…"}</strong>
                </div>
                <button
                  className="btn secondary"
                  type="button"
                  disabled={routeLoading || !selectedDestination}
                  onClick={() => setRouteRefresh(v => v + 1)}
                  title="Recalculate route"
                >
                  Recalculate
                </button>
              </div>

              {/* Route Alternatives Selection (Fastest vs Shortest/Alternative) */}
              {responseOptions.length > 1 && (
                <div className="route-alternatives-container">
                  <div className="route-alternatives-heading">
                    <h5>Route Alternatives</h5>
                    <span>Select preferred road corridor</span>
                  </div>
                  <div className="route-alternatives-list">
                    {responseOptions.map((option, index) => (
                      <label
                        key={option.index ?? index}
                        className={`route-choice ${routeChoice === index ? "selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name="evacuation-route-choice"
                          checked={routeChoice === index}
                          onChange={() => setRouteChoice(index)}
                        />
                        <i className={`route-swatch ${index === 0 ? "blue" : "gray"}`} />
                        <span>
                          <strong>{option.label || `Route option ${index + 1}`} · {routeEta(routeData, option).toFixed(0)} min</strong>
                          <small>{routeDistance(routeData, option).toFixed(1)} km · {option.summary || option.preference || "OpenRouteService road geometry"}</small>
                        </span>
                        {option.recommended && <span className="badge success">RECOMMENDED</span>}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Bar */}
              <div className="route-action-footer">
                <button
                  className="btn"
                  type="button"
                  disabled={!validRoute || confirming}
                  onClick={reviewRoute}
                >
                  Review & Confirm Evacuation Route →
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="route-confirm-backdrop" role="presentation">
          <section className="card route-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="route-confirm-title">
            <h2 id="route-confirm-title">Confirm Evacuation Route</h2>
            <p>Review the calculated route details from the incident to the receiving facility before confirming.</p>
            <dl className="route-confirm-facts">
              <div>
                <dt>Incident (Origin)</dt>
                <dd>INC-{disaster?.id} · {disaster?.disasterType} · {incidentLocation}</dd>
              </div>
              <div>
                <dt>Responding Team</dt>
                <dd>🚒 {assignedTeam?.teamName || "Rescue Team"} {activeMission ? `(Mission ${activeMission.missionCode})` : ""}</dd>
              </div>
              <div>
                <dt>Facility Type</dt>
                <dd>{destinationCategory === "HOSPITAL" ? "Hospital (Medical Care)" : "Shelter (Civilian Relocation)"}</dd>
              </div>
              <div>
                <dt>Destination</dt>
                <dd>{selectedDestination?.name} · {selectedDestination?.address}</dd>
              </div>
              <div>
                <dt>Road Distance</dt>
                <dd>{routeDistKm.toFixed(1)} km</dd>
              </div>
              <div>
                <dt>Est. Travel Time</dt>
                <dd>{routeEtaMin.toFixed(0)} min ({isFallback ? "straight-line estimate" : "road routing"})</dd>
              </div>
            </dl>
            <div className="route-confirm-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={confirming}
                onClick={() => setShowConfirmation(false)}
              >
                Back to Edit
              </button>
              <button
                type="button"
                className="btn"
                disabled={confirming}
                onClick={confirmEvacuationRoute}
              >
                {confirming ? "Saving…" : "Confirm and Dispatch Route"}
              </button>
            </div>
          </section>
        </div>
      )}
    </AppLayout>
  )
}
