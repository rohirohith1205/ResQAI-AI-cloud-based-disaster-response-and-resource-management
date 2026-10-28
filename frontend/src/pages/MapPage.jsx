import React, { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import AppLayout from "../components/layout/AppLayout"
import LiveMap from "../components/LiveMap"
import { useAuth } from "../context/AuthContext"
import {
  aiApi,
  disasterApi,
  fireApi,
  hospitalApi,
  rescueTeamApi,
  resourceApi,
  routeApi,
  shelterApi
} from "../services/api"
import toast from "react-hot-toast"
import "./MapPage.css"

const ACTIVE_STATUSES = new Set(["PENDING", "VERIFIED", "ASSIGNED", "RESOURCES_DISPATCHED", "IN_PROGRESS"])
const INITIAL_LAYERS = { disasters: true, teams: true, hospitals: true, shelters: true, fires: true, supplies: true }
const text = value => String(value ?? "").trim()
const normalized = value => text(value).toUpperCase().replaceAll(" ", "_")

function hasCoordinates(item) {
  const latitude = Number(item?.latitude)
  const longitude = Number(item?.longitude)
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180
    && !(latitude === 0 && longitude === 0)
}

function locationKey(item) {
  return `${item.entityType}-${item.entityId ?? item.id ?? item.name}`
}

function getRows(response) {
  const data = response?.data
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.content)) return data.content
  return []
}

async function getAllDisasters() {
  const first = await disasterApi.getAll({ page: 0, size: 100, sortBy: "date", sortDir: "desc" })
  if (Array.isArray(first.data)) return first.data
  const firstPage = first.data || {}
  const pages = Array.from({ length: Math.max(0, (firstPage.totalPages || 1) - 1) }, (_, index) => index + 1)
  const remaining = await Promise.all(pages.map(page => disasterApi.getAll({
    page, size: firstPage.size || 100, sortBy: "date", sortDir: "desc"
  })))
  return [...(firstPage.content || []), ...remaining.flatMap(getRows)]
}

function distanceKm(from, to) {
  if (!hasCoordinates(from) || !hasCoordinates(to)) return null
  const radians = value => value * Math.PI / 180
  const latitudeDelta = radians(Number(to.latitude) - Number(from.latitude))
  const longitudeDelta = radians(Number(to.longitude) - Number(from.longitude))
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(Number(from.latitude))) * Math.cos(radians(Number(to.latitude)))
    * Math.sin(longitudeDelta / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const responseIsAvailable = team => normalized(team.status) === "AVAILABLE"

function capabilityFor(disaster) {
  const type = normalized(disaster?.disasterType)
  if (type.includes("FLOOD") || type.includes("TSUNAMI")) return ["boat", "water", "rescue", "swift water"]
  if (type.includes("FIRE") || type.includes("WILDFIRE")) return ["fire", "firefight", "hazmat"]
  if (type.includes("EARTHQUAKE") || type.includes("LANDSLIDE")) return ["search", "collapse", "rescue", "urban"]
  if (type.includes("CYCLONE")) return ["rescue", "evacuation", "water"]
  return ["rescue", "medical", "response"]
}

function recommendedAssistance(disaster) {
  const type = normalized(disaster?.disasterType)
  if (type.includes("FLOOD") || type.includes("TSUNAMI")) return [
    ["Rescue", "Water-related incidents may require extracting people from unsafe areas; confirm with responders."],
    ["Medical aid", "Assess for injuries or urgent health needs at the scene."],
    ["Evacuation", "Consider relocation where people or access routes are at risk."],
    ["Water and shelter", "Consider these for displaced residents; availability is shown from recorded facilities only."]
  ]
  if (type.includes("FIRE") || type.includes("WILDFIRE")) return [
    ["Firefighting", "The reported incident is a fire; confirm hazards and safe access before dispatch."],
    ["Rescue and evacuation", "Check whether people are trapped or need to leave the affected area."],
    ["Medical aid", "Assess for smoke exposure or burn injuries with on-scene responders."]
  ]
  if (type.includes("EARTHQUAKE") || type.includes("LANDSLIDE")) return [
    ["Search and rescue", "Structural or slope hazards may leave people inaccessible; confirm site safety first."],
    ["Medical aid", "Assess for injuries and urgent care needs."],
    ["Evacuation and shelter", "Consider relocation where structures or slopes are unsafe."]
  ]
  if (type.includes("CYCLONE")) return [
    ["Rescue and evacuation", "Severe weather can affect exposed communities; confirm immediate risks."],
    ["Medical aid", "Assess injuries and health needs through responders."],
    ["Food, water and shelter", "Consider support for displaced residents; verify stock and capacity before directing people."]
  ]
  return [
    ["Rescue", "Confirm whether anyone needs urgent extraction or assistance."],
    ["Medical aid", "Confirm injuries or urgent health needs with responders."]
  ]
}

function incidentAction(disaster) {
  const type = normalized(disaster?.disasterType)
  if (type.includes("FLOOD") || type.includes("TSUNAMI")) return "Assess people at risk and prioritize water rescue and evacuation based on field confirmation."
  if (type.includes("FIRE") || type.includes("WILDFIRE")) return "Prioritize fire suppression and confirm whether evacuation or medical support is required."
  if (type.includes("EARTHQUAKE") || type.includes("LANDSLIDE")) return "Request a site safety assessment and prioritize search-and-rescue where access is safe."
  if (type.includes("CYCLONE")) return "Confirm immediate life-safety needs and prepare evacuation support for exposed areas."
  return "Verify immediate life-safety needs with responders and dispatch the appropriate available unit."
}

function calculatePriority(disaster, teams, hospitals, shelters, analysis = null) {
  const severity = normalized(disaster.severity)
  const severityScore = ({ CRITICAL: 100, HIGH: 78, MEDIUM: 55, LOW: 30 })[severity] ?? 35
  const type = normalized(disaster.disasterType)
  const timeSensitive = /FLOOD|FIRE|EARTHQUAKE|CYCLONE|TSUNAMI|LANDSLIDE/.test(type)
  const reportedAt = new Date(disaster.date).getTime()
  const hoursOld = Number.isFinite(reportedAt) ? Math.max(0, (Date.now() - reportedAt) / 3600000) : null
  const ageAdjustment = hoursOld == null ? 0 : Math.min(20, hoursOld * 2)
  const availableTeams = teams.filter(responseIsAvailable)
  const locatedAvailableTeams = hasCoordinates(disaster)
    ? availableTeams.filter(team => hasCoordinates(team) && distanceKm(disaster, team) != null).length
    : null
  const resourceAdjustment = locatedAvailableTeams === 0 ? 12 : locatedAvailableTeams === 1 ? 6 : 0
  const modelScore = analysis?.priority?.score
  const baseScore = Number.isFinite(Number(modelScore))
    ? Number(modelScore)
    : severityScore * 0.62 + (timeSensitive ? 15 : 5)
  const score = Math.min(100, Math.round(baseScore + ageAdjustment + resourceAdjustment))
  const reasons = (analysis?.priority?.factors || [])
    .slice()
    .sort((left, right) => Number(right.contribution || 0) - Number(left.contribution || 0))
    .slice(0, 2)
    .map(factor => `${factor.name}: ${factor.description} (${Number(factor.contribution || 0).toFixed(1)} weighted points)`)
  if (!reasons.length) reasons.push(`Reported severity: ${disaster.severity || "not provided"}`)
  if (timeSensitive) reasons.push("Disaster type is time-sensitive under the incident response rules.")
  if (hoursOld != null && ageAdjustment > 0) reasons.push(`Report age adds ${ageAdjustment.toFixed(1)} urgency points (${hoursOld.toFixed(1)} hours since report).`)
  if (locatedAvailableTeams === 0) reasons.push("No available response team with known coordinates was found.")
  else if (locatedAvailableTeams != null) reasons.push(`${locatedAvailableTeams} available team(s) have known coordinates; distance is considered for response matching.`)
  if (resourceAdjustment > 0) reasons.push(`Limited located available teams add ${resourceAdjustment} operational urgency points.`)
  return {
    score,
    label: score >= 80 ? "CRITICAL" : score >= 60 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW",
    reasons,
    source: analysis ? "AI engine + operational rules" : "Rule-based fallback",
    action: incidentAction(disaster),
    estimatedPopulation: analysis?.damage?.affectedPopulation ?? null
  }
}

function formatDate(value) {
  return value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString() : "Not reported"
}

const formatDistance = value => value == null ? "Distance unavailable" : `${value.toFixed(1)} km`

export default function MapPage() {
  const [searchParams] = useSearchParams()
  const { user, hasPermission } = useAuth()
  const [disasters, setDisasters] = useState([])
  const [teams, setTeams] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [shelters, setShelters] = useState([])
  const [fires, setFires] = useState([])
  const [resources, setResources] = useState([])
  const [loadErrors, setLoadErrors] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedMapItem, setSelectedMapItem] = useState(null)
  const [priorities, setPriorities] = useState([])
  const [priorityLoading, setPriorityLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState("ALL")
  const [severityFilter, setSeverityFilter] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [layers, setLayers] = useState(INITIAL_LAYERS)
  const [activeTab, setActiveTab] = useState("recommendations")
  const [route, setRoute] = useState(null)
  const [routeTeamId, setRouteTeamId] = useState(null)
  const [routingTeamId, setRoutingTeamId] = useState(null)
  const [assigningTeamId, setAssigningTeamId] = useState(null)
  const canAssign = user?.role === "ADMIN" && hasPermission("RESCUE_TEAM_MANAGE")

  useEffect(() => {
    let cancelled = false
    async function loadData() {
      setLoading(true)
      const requests = await Promise.allSettled([
        getAllDisasters(), rescueTeamApi.getAll(), hospitalApi.getAll(), shelterApi.getAll(), fireApi.getAll(), resourceApi.getAll()
      ])
      if (cancelled) return
      const [disasterResult, teamResult, hospitalResult, shelterResult, fireResult, resourceResult] = requests
      const results = [disasterResult, teamResult, hospitalResult, shelterResult, fireResult, resourceResult]
      const labels = ["Incidents", "Rescue teams", "Hospitals", "Shelters", "Fire detections", "Supply records"]
      setLoadErrors(results.flatMap((result, index) => result.status === "rejected" ? [`${labels[index]} could not be loaded.`] : []))
      const records = disasterResult.status === "fulfilled" ? disasterResult.value : []
      setDisasters(records)
      setTeams(teamResult.status === "fulfilled" ? getRows(teamResult.value) : [])
      setHospitals(hospitalResult.status === "fulfilled" ? getRows(hospitalResult.value) : [])
      setShelters(shelterResult.status === "fulfilled" ? getRows(shelterResult.value) : [])
      setFires(fireResult.status === "fulfilled" ? getRows(fireResult.value) : [])
      setResources(resourceResult.status === "fulfilled" ? getRows(resourceResult.value) : [])
      const requestedId = searchParams.get("incidentId")
      const requested = records.find(item => String(item.id) === requestedId)
      setSelectedId(requested?.id ?? records[0]?.id ?? null)
      setLoading(false)
    }
    loadData().catch(() => {
      if (!cancelled) {
        setLoadErrors(["Map data could not be loaded from the server."])
        setLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [searchParams])

  const filteredDisasters = useMemo(() => disasters.filter(disaster => {
    const query = searchQuery.trim().toLowerCase()
    const matchesSearch = !query || [disaster.disasterType, disaster.location, disaster.id, disaster.reportId]
      .some(value => text(value).toLowerCase().includes(query))
    return matchesSearch
      && (typeFilter === "ALL" || normalized(disaster.disasterType) === typeFilter)
      && (severityFilter === "ALL" || normalized(disaster.severity) === severityFilter)
      && (statusFilter === "ALL" || normalized(disaster.status) === statusFilter)
  }), [disasters, searchQuery, typeFilter, severityFilter, statusFilter])
  const selectedDisaster = disasters.find(item => String(item.id) === String(selectedId)) || null
  const activeDisasters = useMemo(() => disasters.filter(item => ACTIVE_STATUSES.has(normalized(item.status))), [disasters])

  useEffect(() => {
    let cancelled = false
    if (!activeDisasters.length) {
      setPriorities([])
      setPriorityLoading(false)
      return () => { cancelled = true }
    }
    setPriorityLoading(true)
    Promise.all(activeDisasters.map(async disaster => {
      let analysis = null
      if (hasCoordinates(disaster)) {
        try {
          const response = await aiApi.analyze({
            disasterType: disaster.disasterType,
            severity: disaster.severity,
            location: disaster.location,
            latitude: Number(disaster.latitude),
            longitude: Number(disaster.longitude)
          })
          analysis = response.data
        } catch {
          analysis = null
        }
      }
      return { disaster, ...calculatePriority(disaster, teams, hospitals, shelters, analysis) }
    })).then(results => {
      if (!cancelled) {
        setPriorities(results.sort((left, right) => right.score - left.score))
        setPriorityLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [activeDisasters, teams, hospitals, shelters])

  const supplyLocations = useMemo(() => {
    const groups = new Map()
    resources.filter(hasCoordinates).forEach(resource => {
      const key = `${resource.location || ""}:${Number(resource.latitude)}:${Number(resource.longitude)}`
      if (!groups.has(key)) groups.set(key, { ...resource, items: [] })
      groups.get(key).items.push(resource)
    })
    return [...groups.values()].map((group, index) => ({
      ...group,
      entityType: "SUPPLY",
      entityId: group.id ?? `supply-${index}`,
      name: group.location || "Inventory location",
      markerColor: "purple",
      markerLabel: "S",
      availableStock: group.items.filter(item => item.available).reduce((total, item) => total + Number(item.quantity || 0), 0)
    }))
  }, [resources])

  const mapLocations = useMemo(() => [
    ...(layers.disasters ? filteredDisasters.filter(hasCoordinates).map(item => ({ ...item, entityType: "DISASTER", entityId: item.id, name: item.disasterType, markerColor: normalized(item.severity) === "CRITICAL" ? "red" : "orange", markerLabel: "!" })) : []),
    ...(layers.teams ? teams.filter(hasCoordinates).map(item => ({ ...item, entityType: "RESCUE_TEAM", entityId: item.id, name: item.teamName, markerColor: responseIsAvailable(item) ? "blue" : "gray", markerLabel: "R" })) : []),
    ...(layers.hospitals ? hospitals.filter(hasCoordinates).map(item => ({ ...item, entityType: "HOSPITAL", entityId: item.id, markerColor: "green", markerLabel: "H" })) : []),
    ...(layers.shelters ? shelters.filter(hasCoordinates).map(item => ({ ...item, entityType: "SHELTER", entityId: item.id, markerColor: "teal", markerLabel: "S" })) : []),
    ...(layers.fires ? fires.filter(hasCoordinates).map(item => ({ ...item, entityType: "FIRE_DETECTION", entityId: item.fireId, name: item.source || "Active fire detection", markerColor: "orange", markerLabel: "F" })) : []),
    ...(layers.supplies ? supplyLocations : [])
  ], [filteredDisasters, teams, hospitals, shelters, fires, layers, supplyLocations])

  const selectedMarkerId = selectedMapItem ? locationKey(selectedMapItem) : selectedDisaster ? `DISASTER-${selectedDisaster.id}` : null
  const mapCenter = hasCoordinates(selectedDisaster)
    ? [Number(selectedDisaster.latitude), Number(selectedDisaster.longitude)]
    : mapLocations[0] ? [Number(mapLocations[0].latitude), Number(mapLocations[0].longitude)] : [20.5937, 78.9629]
  const nearbyTeams = useMemo(() => {
    if (!selectedDisaster) return []
    const capabilities = capabilityFor(selectedDisaster)
    return teams.map(team => {
      const searchable = `${team.specialty || ""} ${team.equipment || ""} ${team.vehicles || ""}`.toLowerCase()
      return { ...team, distance: distanceKm(selectedDisaster, team), capabilityMatch: capabilities.some(value => searchable.includes(value)) }
    }).sort((left, right) => {
      if (responseIsAvailable(left) !== responseIsAvailable(right)) return responseIsAvailable(left) ? -1 : 1
      if (left.capabilityMatch !== right.capabilityMatch) return left.capabilityMatch ? -1 : 1
      if (left.distance != null && right.distance != null) return left.distance - right.distance
      return left.distance == null ? 1 : -1
    })
  }, [selectedDisaster, teams])
  const destinations = useMemo(() => {
    if (!selectedDisaster) return { hospitals: [], shelters: [] }
    const nearest = items => items.map(item => ({ ...item, distance: distanceKm(selectedDisaster, item) })).sort((left, right) => {
      if (left.distance == null) return 1
      if (right.distance == null) return -1
      return left.distance - right.distance
    })
    return { hospitals: nearest(hospitals), shelters: nearest(shelters) }
  }, [selectedDisaster, hospitals, shelters])
  const selectedPriority = priorities.find(item => String(item.disaster.id) === String(selectedId))

  function selectIncident(disaster, fromPriority = false) {
    setSelectedId(disaster.id)
    setSelectedMapItem(null)
    setActiveTab("incident")
    setRoute(null)
    setRouteTeamId(null)
    if (fromPriority) {
      setSearchQuery("")
      setTypeFilter("ALL")
      setSeverityFilter("ALL")
      setStatusFilter("ALL")
      setLayers(current => ({ ...current, disasters: true }))
    }
  }

  function selectMapItem(item) {
    if (item.entityType === "DISASTER") {
      const disaster = disasters.find(value => String(value.id) === String(item.entityId))
      if (disaster) selectIncident(disaster)
      return
    }
    setSelectedMapItem(item)
    setActiveTab(item.entityType === "RESCUE_TEAM" ? "teams" : "destinations")
  }

  async function showRoute(team) {
    if (!selectedDisaster || !hasCoordinates(selectedDisaster) || !hasCoordinates(team)) {
      toast.error("Incident and team coordinates are required to calculate a route.")
      return
    }
    setRoutingTeamId(team.id)
    try {
      const response = await routeApi.calculate({
        start: { latitude: Number(team.latitude), longitude: Number(team.longitude) },
        end: { latitude: Number(selectedDisaster.latitude), longitude: Number(selectedDisaster.longitude) },
        mode: "fastest", emergencyMode: true, alternativesCount: 0, avoidRoadClosures: true
      })
      setRoute(response.data)
      setRouteTeamId(team.id)
      toast.success(response.data?.fallback ? "Route shown using the routing fallback." : "Road route shown.")
    } catch {
      toast.error("Route could not be calculated. Check routing availability and try again.")
    } finally {
      setRoutingTeamId(null)
    }
  }

  async function assignTeam(team) {
    if (!canAssign || !selectedDisaster) return
    if (!window.confirm(`Assign ${team.teamName} to incident INC-${selectedDisaster.id}?`)) return
    setAssigningTeamId(team.id)
    try {
      const response = await rescueTeamApi.assignToDisaster(team.id, selectedDisaster.id)
      setTeams(current => current.map(item => item.id === team.id ? { ...item, ...response.data } : item))
      if (["PENDING", "VERIFIED"].includes(normalized(selectedDisaster.status))) {
        setDisasters(current => current.map(item => String(item.id) === String(selectedDisaster.id)
          ? { ...item, status: "ASSIGNED" }
          : item))
      }
      const [teamRefresh, incidentRefresh] = await Promise.allSettled([
        rescueTeamApi.getAll(), disasterApi.getById(selectedDisaster.id)
      ])
      if (teamRefresh.status === "fulfilled") setTeams(getRows(teamRefresh.value))
      if (incidentRefresh.status === "fulfilled") {
        const updatedIncident = incidentRefresh.value.data
        setDisasters(current => current.map(item => item.id === updatedIncident.id ? updatedIncident : item))
      }
      toast.success(`${team.teamName} assigned to INC-${selectedDisaster.id}.`)
    } catch (error) {
      toast.error(error.response?.data?.message || "Team assignment failed. No success was recorded.")
    } finally {
      setAssigningTeamId(null)
    }
  }

  const tabs = [["recommendations", "AI Recommendations"], ["incident", "Incident Details"], ["assistance", "Required Assistance"], ["teams", "Nearby Teams"], ["destinations", "Hospitals & Shelters"]]
  const types = [...new Set(disasters.map(item => text(item.disasterType)).filter(Boolean))].sort()
  const severities = [...new Set(disasters.map(item => text(item.severity)).filter(Boolean))].sort()
  const statuses = [...new Set(disasters.map(item => text(item.status)).filter(Boolean))].sort()

  return (
    <AppLayout title="Live Disaster Map" subtitle="Live incident, facility and responder intelligence">
      <div className="map-monitoring">
        <div className="map-toolbar">
          <label className="search map-search">
            <span className="icon" aria-hidden="true">⌕</span>
            <input placeholder="Search incident ID, location or type" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} />
          </label>
          <select value={typeFilter} onChange={event => setTypeFilter(event.target.value)} aria-label="Filter disaster type">
            <option value="ALL">All disaster types</option>{types.map(type => <option key={type} value={normalized(type)}>{type}</option>)}
          </select>
          <select value={severityFilter} onChange={event => setSeverityFilter(event.target.value)} aria-label="Filter severity">
            <option value="ALL">All severities</option>{severities.map(value => <option key={value} value={normalized(value)}>{value}</option>)}
          </select>
          <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filter status">
            <option value="ALL">All statuses</option>{statuses.map(value => <option key={value} value={normalized(value)}>{value.replaceAll("_", " ")}</option>)}
          </select>
          <span className="map-result-count">{filteredDisasters.length} incident{filteredDisasters.length === 1 ? "" : "s"}</span>
        </div>

        <div className="map-workspace map-dashboard-grid">
          <section className="map-main-column" aria-label="Disaster map">
            <div className="map-layer-controls" aria-label="Map layers">
              {[["disasters", "Incidents", "red"], ["teams", "Rescue teams", "blue"], ["hospitals", "Hospitals", "green"], ["shelters", "Shelters", "teal"], ["fires", "Fire detections", "orange"], ["supplies", "Supply records", "purple"]].map(([key, label, color]) => (
                <label className="map-layer-toggle" key={key}><input type="checkbox" checked={layers[key]} onChange={() => setLayers(current => ({ ...current, [key]: !current[key] }))} /><i className={`layer-dot ${color}`} />{label}</label>
              ))}
            </div>
            {loadErrors.length > 0 && <div className="map-load-warning" role="status">{loadErrors.join(" ")}</div>}
            <div className="map-leaflet-frame">
              <LiveMap className="map-page-leaflet" locations={mapLocations} center={mapCenter} zoom={hasCoordinates(selectedDisaster) ? 12 : mapLocations.length ? 7 : 5} clusterEnabled={false} route={route} selectedLocationId={selectedMarkerId} onSelectLocation={selectMapItem} />
              {loading && <div className="map-loading-overlay">Loading live records…</div>}
              {!loading && mapLocations.length === 0 && <div className="map-empty-overlay">No mapped records with valid coordinates in the selected layers.</div>}
            </div>
            <div className="map-source-note"><span>Fire stations: no station directory is exposed by the current backend.</span><span>Supply markers are located inventory records, not a separate warehouse registry.</span></div>
          </section>

          <aside className="card map-info-panel" aria-label="Incident information">
            <div className="map-panel-heading">
              <div><strong>{selectedDisaster ? `INC-${selectedDisaster.id}` : "Incident intelligence"}</strong><span>{selectedDisaster?.disasterType || "Select an incident"}</span></div>
              {selectedDisaster && <span className={`badge ${normalized(selectedDisaster.severity) === "CRITICAL" ? "danger" : "warning"}`}>{selectedDisaster.severity || "Unrated"}</span>}
            </div>
            <div className="map-panel-tabs" role="tablist" aria-label="Incident information sections">
              {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={activeTab === id} className={activeTab === id ? "active" : ""} onClick={() => setActiveTab(id)}>{label}</button>)}
            </div>
            <div className="map-panel-content">
              {selectedMapItem && selectedMapItem.entityType !== "DISASTER" && <section className="map-selected-facility">
                <div className="map-section-title"><h3>Selected map location</h3><button type="button" className="text-btn" onClick={() => setSelectedMapItem(null)}>Clear</button></div>
                <strong>{selectedMapItem.name || selectedMapItem.teamName || selectedMapItem.entityType}</strong>
                <span>{selectedMapItem.entityType.replaceAll("_", " ")}{selectedMapItem.location ? ` · ${selectedMapItem.location}` : ""}</span>
                {selectedMapItem.entityType === "RESCUE_TEAM" && <span>Capability: {selectedMapItem.specialty || selectedMapItem.equipment || selectedMapItem.vehicles || "Not recorded"} · Availability: {selectedMapItem.status || "Not reported"}</span>}
                {selectedMapItem.entityType === "HOSPITAL" && <span>{selectedMapItem.availableBeds} beds · {selectedMapItem.icuBeds} ICU beds · {selectedMapItem.doctorsAvailable} doctors available · blood bank {selectedMapItem.bloodBank ? "recorded" : "not recorded"}</span>}
                {selectedMapItem.entityType === "SHELTER" && <span>{Math.max(0, Number(selectedMapItem.capacity || 0) - Number(selectedMapItem.occupancy || 0))} spaces of {selectedMapItem.capacity} remaining · food {selectedMapItem.foodAvailable ? "available" : "not available"} · water {selectedMapItem.waterAvailable ? "available" : "not available"}</span>}
                {selectedMapItem.entityType === "FIRE_DETECTION" && <span>Confidence: {selectedMapItem.confidence ?? "not reported"} · Fire radiative power: {selectedMapItem.frp ?? "not reported"} MW · Satellite: {selectedMapItem.satellite || "not reported"}</span>}
                {selectedMapItem.entityType === "SUPPLY" && <span>{(selectedMapItem.items || []).map(item => `${item.resourceType}: ${item.quantity} (${item.available ? "available" : "unavailable"})`).join(" · ") || "No stock records"}</span>}
                {hasCoordinates(selectedMapItem) && <a href={`https://www.google.com/maps?q=${selectedMapItem.latitude},${selectedMapItem.longitude}`} target="_blank" rel="noreferrer">Open location in Maps</a>}
              </section>}

              {activeTab === "recommendations" && <section className="map-priority-section">
                <div className="map-section-title"><h3>Active incident priority</h3><span>{activeDisasters.length} active</span></div>
                <p className="map-method-note">Existing AI analysis where available, adjusted by report age and recorded response availability. Estimates are not reported facts; this is not a Gemini assessment.</p>
                {priorityLoading && <div className="map-inline-state">Calculating explainable priorities…</div>}
                {!priorityLoading && priorities.length === 0 && <div className="map-inline-state">No active incidents to prioritize.</div>}
                <div className="map-priority-list">{priorities.map((item, index) => <button className={`map-priority-item ${String(selectedId) === String(item.disaster.id) ? "selected" : ""}`} key={item.disaster.id} type="button" onClick={() => selectIncident(item.disaster, true)}>
                  <span className="priority-rank">{index + 1}</span>
                  <span className="priority-copy"><strong>INC-{item.disaster.id} · {item.disaster.disasterType}</strong><small>{item.disaster.location || "Location not reported"}</small>{item.reasons.map(reason => <small key={reason}>{reason}</small>)}<small className="priority-action">Next: {item.action}</small></span>
                  <span className="priority-score"><b>{item.score}</b><small>{item.label}</small></span>
                </button>)}</div>
                {selectedPriority && <p className="map-priority-source">Ranking source: {selectedPriority.source}. Model-derived factors are estimates where applicable.</p>}
              </section>}

              {activeTab === "incident" && <section className="map-incident-details">
                {!selectedDisaster ? <div className="map-inline-state">Select a reported incident on the map or priority list.</div> : <>
                  <div className="map-section-title"><h3>Incident details</h3><span>{selectedDisaster.status?.replaceAll("_", " ") || "Status unavailable"}</span></div>
                  <dl className="map-fact-grid">
                    <div><dt>Incident ID</dt><dd>{selectedDisaster.reportId || `INC-${selectedDisaster.id}`}</dd></div>
                    <div><dt>Type</dt><dd>{selectedDisaster.disasterType || "Not reported"}</dd></div>
                    <div><dt>Severity</dt><dd>{selectedDisaster.severity || "Not reported"}</dd></div>
                    <div><dt>Reported</dt><dd>{formatDate(selectedDisaster.date)}</dd></div>
                    <div><dt>Location</dt><dd>{selectedDisaster.location || selectedDisaster.address || "Not reported"}</dd></div>
                    <div><dt>Affected people</dt><dd>Not recorded</dd></div>
                    <div><dt>Coordinates</dt><dd>{hasCoordinates(selectedDisaster) ? `${Number(selectedDisaster.latitude).toFixed(5)}, ${Number(selectedDisaster.longitude).toFixed(5)}` : "Not available"}</dd></div>
                  </dl>
                  <div className="map-description"><strong>Description</strong><p>{selectedDisaster.description || "No description recorded."}</p></div>
                  {selectedPriority?.estimatedPopulation != null && <p className="map-estimate-note">AI model estimate of affected population: {selectedPriority.estimatedPopulation.toLocaleString()}. This is an estimate, not a reported incident count.</p>}
                </>}
              </section>}

              {activeTab === "assistance" && <section>
                {!selectedDisaster ? <div className="map-inline-state">Select an incident to review suggested needs.</div> : <>
                  <div className="map-section-title"><h3>Assistance to assess</h3><span>Recommendations</span></div>
                  <p className="map-method-note">Needs are suggested from the reported disaster type and severity. The incident record does not contain a confirmed assistance checklist.</p>
                  {recommendedAssistance(selectedDisaster).map(([need, reason]) => <div className="map-assistance-row" key={need}><strong>{need}</strong><span>{reason}</span></div>)}
                  <p className="map-action-callout"><b>Immediate action:</b> {selectedPriority?.action || incidentAction(selectedDisaster)}</p>
                </>}
              </section>}

              {activeTab === "teams" && <section>
                {!selectedDisaster ? <div className="map-inline-state">Select an incident to rank response teams.</div> : <>
                  <div className="map-section-title"><h3>Response teams</h3><span>{nearbyTeams.length} records</span></div>
                  <p className="map-method-note">Sorted by recorded availability, capability match and straight-line distance where coordinates exist. Travel time appears after route calculation.</p>
                  {nearbyTeams.length === 0 && <div className="map-inline-state">No rescue-team records are available.</div>}
                  {nearbyTeams.map(team => <article className="map-team-row" key={team.id}>
                    <div className="map-team-row-head"><div><strong>{team.teamName || `Team ${team.id}`}</strong><small>{team.specialty || team.equipment || team.vehicles || "Capability not recorded"}</small></div><span className={`availability ${responseIsAvailable(team) ? "available" : "unavailable"}`}>{team.status || "Status unknown"}</span></div>
                    <div className="map-team-meta"><span>{formatDistance(team.distance)}</span><span>{team.memberCount ? `${team.memberCount} members` : "Member count not recorded"}</span>{team.capabilityMatch && <span>Capability match</span>}</div>
                    {routeTeamId === team.id && route && <div className="map-route-summary">Road route: {route.totalDistanceKm ?? route.totalDistance ?? "Distance unavailable"} km · {route.totalTimeMinutes ?? route.estimatedTime ?? "Travel time unavailable"} min {route.provider ? `· ${route.provider}` : ""}</div>}
                    <div className="map-row-actions"><button type="button" className="btn secondary" disabled={routingTeamId === team.id} onClick={() => showRoute(team)}>{routingTeamId === team.id ? "Routing…" : "View route"}</button>{canAssign && <button type="button" className="btn" disabled={!responseIsAvailable(team) || assigningTeamId === team.id} onClick={() => assignTeam(team)}>{assigningTeamId === team.id ? "Assigning…" : "Assign team"}</button>}</div>
                  </article>)}
                  {!canAssign && <p className="map-permission-note">Assignment requires an administrator account with team-management permission.</p>}
                </>}
              </section>}

              {activeTab === "destinations" && <section>
                {!selectedDisaster ? <div className="map-inline-state">Select an incident to find nearby destinations.</div> : <>
                  <div className="map-section-title"><h3>Hospitals</h3><span>{destinations.hospitals.length} records</span></div>
                  {destinations.hospitals.length === 0 && <div className="map-inline-state">No hospitals are available.</div>}
                  {destinations.hospitals.map(hospital => <article className="map-destination-row" key={`hospital-${hospital.id}`}>
                    <strong>{hospital.name || `Hospital ${hospital.id}`}</strong><span>{formatDistance(hospital.distance)} · {hospital.address || "Address not recorded"}</span>
                    <span>{hospital.availableBeds} available beds · {hospital.icuBeds} ICU beds · {hospital.doctorsAvailable} available doctors</span><span>Blood bank: {hospital.bloodBank ? "recorded" : "not recorded as available"}</span>
                    <div className="map-row-actions"><button type="button" className="btn secondary" onClick={() => selectMapItem({ ...hospital, entityType: "HOSPITAL", entityId: hospital.id, name: hospital.name })}>Select on map</button>{hasCoordinates(hospital) && <a className="btn secondary" href={`https://www.google.com/maps?q=${hospital.latitude},${hospital.longitude}`} target="_blank" rel="noreferrer">Open hospital</a>}</div>
                  </article>)}
                  <div className="map-section-title"><h3>Shelters</h3><span>{destinations.shelters.length} records</span></div>
                  {destinations.shelters.length === 0 && <div className="map-inline-state">No shelters are available.</div>}
                  {destinations.shelters.map(shelter => {
                    const remaining = Math.max(0, Number(shelter.capacity || 0) - Number(shelter.occupancy || 0))
                    return <article className="map-destination-row" key={`shelter-${shelter.id}`}>
                      <strong>{shelter.name || `Shelter ${shelter.id}`}</strong><span>{formatDistance(shelter.distance)} · {shelter.address || "Address not recorded"}</span>
                      <span className={remaining === 0 ? "capacity-full" : ""}>{remaining} of {shelter.capacity} spaces remaining{remaining === 0 ? " · FULL" : ""}</span>
                      <span>Food {shelter.foodAvailable ? "available" : "not available"} · Water {shelter.waterAvailable ? "available" : "not available"} · Medical kits {shelter.medicalKits}</span>
                      <div className="map-row-actions"><button type="button" className="btn secondary" onClick={() => selectMapItem({ ...shelter, entityType: "SHELTER", entityId: shelter.id, name: shelter.name })}>Select on map</button>{hasCoordinates(shelter) && <a className="btn secondary" href={`https://www.google.com/maps?q=${shelter.latitude},${shelter.longitude}`} target="_blank" rel="noreferrer">Open shelter</a>}</div>
                    </article>
                  })}
                  <div className="map-section-title"><h3>Located supply stock</h3><span>{supplyLocations.length} locations</span></div>
                  <p className="map-method-note">The backend exposes inventory records, not warehouse facility records.</p>
                  {supplyLocations.map(location => <article className="map-destination-row" key={locationKey(location)}>
                    <strong>{location.name}</strong><span>{formatDistance(distanceKm(selectedDisaster, location))}</span>
                    <span>{location.items.filter(item => item.available).map(item => `${item.resourceType}: ${item.quantity}`).join(" · ") || "No available stock recorded"}</span>
                    <button type="button" className="btn secondary" onClick={() => selectMapItem(location)}>Select supply location</button>
                  </article>)}
                  <div className="map-unavailable-source">Fire-station facility details are not available through the current backend API.</div>
                </>}
              </section>}
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  )
}
