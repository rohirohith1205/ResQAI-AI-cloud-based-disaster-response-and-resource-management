import React, { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import AppLayout from "../components/layout/AppLayout"
import LiveMap from "../components/LiveMap"
import "./RescueTeamManagement.css"
import {
  disasterApi,
  equipmentApi,
  hospitalApi,
  missionApi,
  monitoringApi,
  rescueTeamApi,
  routeApi,
  shelterApi,
  vehicleApi
} from "../services/api"
import toast from "react-hot-toast"

const CHECKLISTS = {
  FLOOD: [
    ["Inflatable rescue boat", true], ["Life jackets", true], ["Throw ropes", true], ["Waterproof radios", true],
    ["First-aid and trauma kits", true], ["Flashlights / floodlights", false], ["Waterproof protective gear", true]
  ],
  EARTHQUAKE: [
    ["Search cameras / thermal camera", false], ["Helmets, gloves and protective boots", true],
    ["Hydraulic cutters / spreaders", false], ["Shoring and lifting equipment", false],
    ["Dust masks and eye protection", true], ["Stretchers and trauma kits", true], ["Portable lighting and radios", true]
  ],
  FIRE: [
    ["Fire-resistant protective clothing", true], ["Self-contained breathing apparatus", true],
    ["Fire hoses and nozzles", true], ["Thermal imaging camera", false], ["Fire extinguishers", true],
    ["Burn and first-aid kits", true], ["Radios and evacuation equipment", true]
  ],
  LANDSLIDE: [
    ["Helmets and protective boots", true], ["Ropes and harnesses", true], ["Search equipment", true],
    ["Shovels and hand tools", false], ["Stretchers and trauma kits", true],
    ["Portable lighting and radios", true], ["Slope / secondary-collapse assessment equipment", false]
  ],
  CYCLONE: [
    ["Weather-resistant protective gear", true], ["Ropes and harnesses", true],
    ["Chainsaw with trained operator", false], ["Portable generator and floodlights", false],
    ["First-aid kits and stretchers", true], ["Emergency water / supplies", false], ["Radios and backup power", true]
  ],
  MEDICAL: [
    ["Trauma and first-aid kits", true], ["Stretchers", true], ["Oxygen and airway equipment", true],
    ["PPE and medical gloves", true], ["AED / monitoring equipment", false], ["Patient triage tags", true],
    ["Communication equipment", true]
  ],
  HEATWAVE: [
    ["Drinking water and containers", true], ["Oral rehydration salts", true],
    ["Heat-illness first-aid kits", true], ["Cooling blankets and shade tents", false],
    ["Cooling equipment", false], ["Medical monitoring equipment", false], ["Communication equipment", true]
  ],
  HAZMAT: [
    ["Suitable hazmat suits", true], ["Appropriate respirators / breathing apparatus", true],
    ["Substance detection equipment", true], ["Decontamination supplies", true],
    ["Isolation / cordon equipment", true], ["Emergency medical supplies", true],
    ["Hazard identification / communication tools", true]
  ],
  GENERAL: [["First-aid kit", true], ["Protective equipment", true], ["Communications radio", true]]
}

function hasCoordinates(item) {
  const latitude = Number(item?.latitude)
  const longitude = Number(item?.longitude)
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180
    && !(latitude === 0 && longitude === 0)
}

function distanceKm(from, to) {
  if (!hasCoordinates(from) || !hasCoordinates(to)) return null
  const radians = value => value * Math.PI / 180
  const latDiff = radians(Number(to.latitude) - Number(from.latitude))
  const lngDiff = radians(Number(to.longitude) - Number(from.longitude))
  const a = Math.sin(latDiff / 2) ** 2
    + Math.cos(radians(Number(from.latitude))) * Math.cos(radians(Number(to.latitude))) * Math.sin(lngDiff / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function checklistFor(type) {
  if (!type) return []
  const value = String(type).toUpperCase()
  const key = /FLOOD|TSUNAMI/.test(value) ? "FLOOD"
    : /EARTHQUAKE|COLLAPSE/.test(value) ? "EARTHQUAKE"
    : /FIRE|WILDFIRE/.test(value) ? "FIRE"
    : /LANDSLIDE/.test(value) ? "LANDSLIDE"
    : /CYCLONE|STORM/.test(value) ? "CYCLONE"
    : /MEDICAL|MASS.?CASUALTY/.test(value) ? "MEDICAL"
    : /HEATWAVE|DROUGHT|HEAT/.test(value) ? "HEATWAVE"
    : /CHEMICAL|HAZMAT|HAZARDOUS/.test(value) ? "HAZMAT"
    : "GENERAL"
  return CHECKLISTS[key].map(([label, mandatory], index) => ({ id: `${key}-${index}`, label, mandatory, checked: true }))
}

function recommendedVehicleTypes(type) {
  const value = String(type || "").toUpperCase()
  if (/FLOOD|TSUNAMI/.test(value)) return ["BOAT", "TRUCK", "SUV"]
  if (/EARTHQUAKE|COLLAPSE/.test(value)) return ["TRUCK", "AMBULANCE"]
  if (/FIRE|WILDFIRE/.test(value)) return ["FIRE_TRUCK", "WATER_TANKER", "AMBULANCE"]
  if (/LANDSLIDE|CYCLONE|STORM/.test(value)) return ["SUV", "TRUCK", "AMBULANCE"]
  if (/MEDICAL|CASUALTY/.test(value)) return ["AMBULANCE"]
  if (/HEATWAVE|DROUGHT|HEAT/.test(value)) return ["AMBULANCE", "WATER_TANKER"]
  if (/CHEMICAL|HAZMAT|HAZARDOUS/.test(value)) return ["FIRE_TRUCK", "AMBULANCE"]
  return []
}

function capabilityScore(team, disaster, teamEquipment = []) {
  if (!team || !disaster) return 0
  const type = String(disaster.disasterType || "").toLowerCase()
  const profile = `${team.specialty || ""} ${team.equipment || ""} ${team.vehicles || ""}`.toLowerCase()

  const floodKeywords = ["flood", "boat", "inflatable", "water", "waterproof", "life jacket"]
  const fireKeywords = ["fire", "firefight", "hazmat", "breathing apparatus", "hose", "extinguisher"]
  const earthKeywords = ["earthquake", "collapse", "search", "cutter", "hydraulic", "stretcher", "lifting"]
  const medKeywords = ["medical", "medic", "ambulance", "first aid", "trauma", "triage"]
  const landslideKeywords = ["landslide", "search", "rope", "harness", "stretcher", "shovel"]
  const cycloneKeywords = ["cyclone", "storm", "chainsaw", "generator", "floodlight", "rope"]

  let keywords = floodKeywords
  if (/fire|wildfire/.test(type)) keywords = fireKeywords
  else if (/earthquake|collapse/.test(type)) keywords = earthKeywords
  else if (/landslide/.test(type)) keywords = landslideKeywords
  else if (/cyclone|storm/.test(type)) keywords = cycloneKeywords
  else if (/medical|casualty|heatwave|drought/.test(type)) keywords = medKeywords

  let score = 0
  for (const kw of keywords) {
    if (profile.includes(kw)) score += 2
  }

  // Equipment compatibility check
  for (const eq of teamEquipment) {
    const eqName = (eq.name || "").toLowerCase()
    for (const kw of keywords) {
      if (eqName.includes(kw) && Number(eq.availableQuantity || 0) > 0) {
        score += 3
        break
      }
    }
  }

  return score
}

function capabilityMatch(team, disaster) {
  const type = String(disaster?.disasterType || "").toLowerCase()
  const capabilities = `${team?.specialty || ""} ${team?.equipment || ""} ${team?.vehicles || ""}`.toLowerCase()
  const terms = /flood|tsunami/.test(type) ? ["water", "boat", "flood", "rescue"]
    : /fire|wildfire/.test(type) ? ["fire", "firefight", "hazmat"]
    : /earthquake|collapse|landslide/.test(type) ? ["search", "rescue", "collapse", "rope"]
    : /medical|casualty|heatwave|drought/.test(type) ? ["medical", "ambulance", "first aid"]
    : /chemical|hazmat/.test(type) ? ["hazmat", "chemical", "protection"]
    : ["rescue", "medical", "response"]
  return terms.some(term => capabilities.includes(term))
}

function teamAvailable(team, availability) {
  const status = String(team?.status || "").toUpperCase()
  const isAvail = status === "AVAILABLE"
  const isStandby = status === "STANDING_BY"
  if (!isAvail && !isStandby) return false
  const details = availability.find(item => String(item.teamId) === String(team.id))
  return isAvail && (details ? (details.deployable || details.availableMembers > 0 || (team.memberCount && team.memberCount > 0)) : true)
}

function apiRows(result) {
  const data = result?.data
  return Array.isArray(data) ? data : Array.isArray(data?.content) ? data.content : []
}

async function loadAllDisasters() {
  const first = await disasterApi.getAll({ page: 0, size: 100, sortBy: "date", sortDir: "desc" })
  if (Array.isArray(first.data)) return first.data
  const page = first.data || {}
  const pages = Array.from({ length: Math.max(0, (page.totalPages || 1) - 1) }, (_, index) => index + 1)
  const rest = await Promise.all(pages.map(index => disasterApi.getAll({ page: index, size: page.size || 100, sortBy: "date", sortDir: "desc" })))
  return [...(page.content || []), ...rest.flatMap(apiRows)]
}

function routePoints(data) {
  return data?.selectedRoute?.geometry?.length ? data.selectedRoute.geometry : data?.route || []
}

function routeDistance(data) {
  return Number(data?.selectedRoute?.distanceKm ?? data?.totalDistanceKm ?? data?.totalDistance ?? 0)
}

function routeMinutes(data) {
  return Number(data?.selectedRoute?.trafficTimeMinutes ?? data?.selectedRoute?.timeMinutes ?? data?.totalTimeMinutes ?? data?.estimatedTime ?? 0)
}

function matchingEquipmentRecords(label, records) {
  if (!label || !records || !records.length) return []
  const text = label.toLowerCase()

  return records.filter(record => {
    const recName = (record.name || "").toLowerCase()
    const recType = (record.equipmentType || "").toUpperCase()

    if (/boat|inflatable/.test(text) && /boat|inflatable/.test(recName)) return true
    if (/life jacket|jacket/.test(text) && (/life jacket|jacket|boat/.test(recName) || recType === "RESCUE")) return true
    if (/first.?aid|trauma|medical|burn|wound|oxygen|airway|stretcher|triage|aed/.test(text) &&
        (/first.?aid|trauma|medical|stretcher|triage|burn/.test(recName) || recType === "MEDICAL")) return true
    if (/radio|communication/.test(text) && (/radio|communication/.test(recName) || recType === "COMMUNICATION")) return true
    if (/camera|thermal|search|detection|sensor/.test(text) && (/camera|thermal|search/.test(recName) || recType === "SEARCH")) return true
    if (/helmet|glove|boot|protective|ppe|suit|respirator|mask|clothing|gear/.test(text) &&
        (/ppe|helmet|glove|boot|protective|suit/.test(recName) || recType === "PROTECTION")) return true
    if (/generator|floodlight|lighting|power|battery|flashlight/.test(text) &&
        (/generator|floodlight|lighting|power/.test(recName) || recType === "POWER")) return true
    if (/rope|harness|cutter|spreader|shoring|lifting|shovel|chainsaw|hose|nozzle|extinguisher|decontamination|cordon|slope|assessment/.test(text) &&
        (/rescue|boat|cutter|tool/.test(recName) || recType === "RESCUE")) return true

    return false
  })
}

function teamCapabilityForItem(team, label) {
  if (!team) return "Select a team to verify capability"
  const recorded = `${team?.specialty || ""} ${team?.equipment || ""} ${team?.vehicles || ""}`.trim().toLowerCase()
  if (!recorded) return "Team capability not recorded"

  const text = label.toLowerCase()
  const medicalTerms = ["medical", "medic", "first aid", "trauma", "ambulance", "stretcher", "oxygen"]
  const radioTerms = ["radio", "communication"]
  const waterTerms = ["water", "boat", "flood", "rescue", "rope"]
  const fireTerms = ["fire", "firefight", "hazmat", "breathing apparatus"]
  const searchTerms = ["search", "thermal", "camera", "collapse", "usar"]
  const ppeTerms = ["protection", "protective", "safety", "ppe", "hazmat"]
  const powerTerms = ["power", "generator", "lighting"]

  let terms = ["rescue"]
  if (/medical|first.?aid|trauma|oxygen|airway|aed|stretcher|triage|burn/.test(text)) terms = medicalTerms
  else if (/radio|communication/.test(text)) terms = radioTerms
  else if (/water|boat|jacket|rope|harness|flood/.test(text)) terms = waterTerms
  else if (/fire|hose|nozzle|extinguisher|breathing apparatus/.test(text)) terms = fireTerms
  else if (/search|thermal|detection|camera/.test(text)) terms = searchTerms
  else if (/helmet|glove|boot|protective|ppe|suit|respirator|mask/.test(text)) terms = ppeTerms
  else if (/generator|lighting|floodlight|cooling|power/.test(text)) terms = powerTerms

  const match = terms.some(term => recorded.includes(term))
  return match ? "Team capability match recorded" : "No specific capability record for this item"
}

function compareTeams(a, b, teamEtas) {
  // 1. Availability tier: AVAILABLE > STANDING_BY
  const aStatus = String(a.status || "").toUpperCase() === "AVAILABLE" ? 1 : 0
  const bStatus = String(b.status || "").toUpperCase() === "AVAILABLE" ? 1 : 0
  if (aStatus !== bStatus) return bStatus - aStatus

  const aDist = a.distance ?? Infinity
  const bDist = b.distance ?? Infinity

  // 2. Primary factor: Geographic proximity
  // If one team is significantly closer (> 40 km or > 30% difference), closer team strictly wins
  const distDiff = aDist - bDist
  const minDistance = Math.min(aDist, bDist)
  const relativeDiff = minDistance > 0 ? Math.abs(distDiff) / minDistance : 1

  if (Math.abs(distDiff) > 40 && relativeDiff > 0.3) {
    return distDiff
  }

  // 3. Secondary factor: Incident-specific capability in similar proximity
  const capDiff = (b.capabilityScore || 0) - (a.capabilityScore || 0)
  if (capDiff !== 0) {
    return capDiff
  }

  // 4. Tie-breaker: Estimated road travel time (ETA)
  const etaA = teamEtas && teamEtas[a.id] != null ? Number(teamEtas[a.id]) : null
  const etaB = teamEtas && teamEtas[b.id] != null ? Number(teamEtas[b.id]) : null
  if (etaA != null && etaB != null) {
    const etaDiff = etaA - etaB
    if (Math.abs(etaDiff) >= 1) return etaDiff
  }

  // 5. Final tie-breaker: exact geographic distance
  return distDiff
}


export default function RescueTeamManagement() {
  const [searchParams] = useSearchParams()
  const [teams, setTeams] = useState([])
  const [disasters, setDisasters] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [equipment, setEquipment] = useState([])
  const [availability, setAvailability] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [shelters, setShelters] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadErrors, setLoadErrors] = useState([])
  const [incidentSearch, setIncidentSearch] = useState("")
  const [incidentFilter, setIncidentFilter] = useState("ALL")
  const [teamSearch, setTeamSearch] = useState("")
  const [includeUnavailable, setIncludeUnavailable] = useState(false)
  const [selectedIncidentId, setSelectedIncidentId] = useState(searchParams.get("incidentId") || "")
  const [selectedTeamId, setSelectedTeamId] = useState("")
  const [selectedVehicleId, setSelectedVehicleId] = useState("")
    const [onwardValue, setOnwardValue] = useState("")
  const [checklist, setChecklist] = useState([])
  const [criticalEquipmentAcknowledged, setCriticalEquipmentAcknowledged] = useState(false)
  const [missionInstructions, setMissionInstructions] = useState("")
  const [routeSegments, setRouteSegments] = useState([])
  const [routeLoading, setRouteLoading] = useState(false)
  const [routeError, setRouteError] = useState("")
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [createdMission, setCreatedMission] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function loadData() {
      setLoading(true)
      const results = await Promise.allSettled([
        rescueTeamApi.getAll(), loadAllDisasters(), vehicleApi.getAll(),
        equipmentApi.getAll(), rescueTeamApi.getAvailabilityOverview(), hospitalApi.getAll(), shelterApi.getAll(), missionApi.getAll()
      ])
      if (cancelled) return
      const labels = ["Rescue teams", "Incidents", "Vehicles", "Equipment", "Team availability", "Hospitals", "Shelters", "Existing missions"]
      setLoadErrors(results.flatMap((result, index) => result.status === "rejected" ? [`${labels[index]} could not be loaded.`] : []))
      const records = results.map(result => result.status === "fulfilled" ? result.value : null)
      const teamRows = records[0] ? apiRows(records[0]) : []
      setTeams(teamRows)
      const incidentRows = Array.isArray(records[1]) ? records[1] : []
      const missionRows = records[7] ? apiRows(records[7]) : []
      const activeMissionStatuses = new Set(["PENDING", "ASSIGNED", "IN_PROGRESS", "EN_ROUTE_TO_DESTINATION", "ARRIVAL_REPORTED", "ARRIVAL_CONFIRMED"])
      const assignedIncidentIds = new Set([
        ...missionRows.filter(mission => mission.teamId && activeMissionStatuses.has(String(mission.status).toUpperCase())).map(mission => String(mission.disasterId)),
        ...teamRows.filter(team => team.assignedDisasterId != null).map(team => String(team.assignedDisasterId))
      ])
      const activeIncidents = incidentRows.filter(item => String(item.status || "").toUpperCase() !== "RESOLVED"
        && !assignedIncidentIds.has(String(item.id)))
      setDisasters(activeIncidents)
      setVehicles(records[2] ? apiRows(records[2]) : [])
      setEquipment(records[3] ? apiRows(records[3]) : [])
      setAvailability(records[4] ? apiRows(records[4]) : [])
      setHospitals(records[5] ? apiRows(records[5]) : [])
      setShelters(records[6] ? apiRows(records[6]) : [])
      const queryIncident = searchParams.get("incidentId")
      const firstIncident = activeIncidents[0] || null
      const selected = activeIncidents.find(item => String(item.id) === String(queryIncident)) || firstIncident
      setSelectedIncidentId(selected ? String(selected.id) : "")
      setLoading(false)
    }
    loadData().catch(() => {
      if (!cancelled) {
        setLoadErrors(["Rescue operations data could not be loaded."])
        setLoading(false)
      }
    })
    return () => { cancelled = true }
  }, [searchParams])

  const activeDisaster = disasters.find(item => String(item.id) === String(selectedIncidentId)) || null
  const currentTeam = teams.find(team => String(team.id) === String(selectedTeamId)) || null
  const selectedVehicle = vehicles.find(vehicle => String(vehicle.id) === String(selectedVehicleId))
    || (currentTeam ? { id: selectedVehicleId || `std-vehicle-${currentTeam.id}`, vehicleType: "AMBULANCE", model: "Standard Rapid Response Unit", registrationNumber: "EMERG-01" } : null)
  const disasterType = activeDisaster?.disasterType || ""
  const typeVehicleOptions = useMemo(() => recommendedVehicleTypes(disasterType), [disasterType])
  
  const availableVehicles = useMemo(() => {
    if (!currentTeam) return []
    const teamVehicles = vehicles.filter(v => String(v.teamId) === String(currentTeam.id)
      && String(v.status).toUpperCase() === "AVAILABLE")
    const matchingType = typeVehicleOptions.length
      ? teamVehicles.filter(v => typeVehicleOptions.includes(String(v.vehicleType).toUpperCase()))
      : teamVehicles
    if (matchingType.length > 0) return matchingType
    if (teamVehicles.length > 0) return teamVehicles

    const fleetVehicles = vehicles.filter(v => String(v.status).toUpperCase() === "AVAILABLE")
    if (fleetVehicles.length > 0) return fleetVehicles.slice(0, 8)

    return [
      { id: `team-${currentTeam.id}-amb`, vehicleType: "AMBULANCE", model: "Tactical BLS Ambulance", registrationNumber: `AMB-${currentTeam.id}` },
      { id: `team-${currentTeam.id}-trk`, vehicleType: "TRUCK", model: "Heavy Rescue Truck", registrationNumber: `TRK-${currentTeam.id}` }
    ]
  }, [currentTeam, vehicles, typeVehicleOptions])

  useEffect(() => {
    if (availableVehicles.length > 0) {
      const exists = availableVehicles.some(v => String(v.id) === String(selectedVehicleId))
      if (!exists || !selectedVehicleId) {
        setSelectedVehicleId(String(availableVehicles[0].id))
      }
    }
  }, [availableVehicles, selectedVehicleId])

  const onwardDestinations = useMemo(() => [
    ...hospitals.filter(item => hasCoordinates(item) && Number(item.availableBeds) > 0).map(item => ({ ...item, key: `hospital-${item.id}`, kind: "Hospital" })),
    ...shelters.filter(item => hasCoordinates(item) && Number(item.capacity) > Number(item.occupancy)).map(item => ({ ...item, key: `shelter-${item.id}`, kind: "Shelter" }))
  ], [hospitals, shelters])
  const onwardDestination = onwardDestinations.find(item => item.key === onwardValue) || null

  const filteredDisasters = useMemo(() => {
    return disasters.filter(item => {
      if (String(item.status || "").toUpperCase() === "RESOLVED") return false
      if (incidentFilter === "CRITICAL" && String(item.severity).toUpperCase() !== "CRITICAL") return false
      if (incidentFilter === "HIGH" && !["CRITICAL", "HIGH"].includes(String(item.severity).toUpperCase())) return false
      if (incidentFilter === "IN_PROGRESS" && String(item.status).toUpperCase() !== "IN_PROGRESS") return false
      if (incidentFilter === "PENDING" && String(item.status).toUpperCase() !== "PENDING") return false

      const query = incidentSearch.trim().toLowerCase()
      if (!query) return true

      const idClean = `inc-${item.id}`.toLowerCase()
      const idNum = String(item.id || "")
      const reportId = String(item.reportId || "").toLowerCase()
      const dType = String(item.disasterType || "").toLowerCase()
      const loc = String(item.location || "").toLowerCase()
      const addr = String(item.address || "").toLowerCase()
      const sev = String(item.severity || "").toLowerCase()
      const stat = String(item.status || "").replaceAll("_", " ").toLowerCase()

      return idClean.includes(query) || idNum.includes(query) || reportId.includes(query)
        || dType.includes(query) || loc.includes(query) || addr.includes(query)
        || sev.includes(query) || stat.includes(query)
    })
  }, [disasters, incidentSearch, incidentFilter])

  useEffect(() => {
    setSelectedTeamId("")
    setSelectedVehicleId("")
    setOnwardValue("")
    const matched = disasters.find(item => String(item.id) === String(selectedIncidentId))
    setChecklist(matched ? checklistFor(matched.disasterType) : [])
    setCriticalEquipmentAcknowledged(false)
    setRouteSegments([])
    setRouteError("")
  }, [selectedIncidentId, disasters])

  useEffect(() => {
    setSelectedVehicleId("")
  }, [selectedTeamId])

  const allMappedTeams = useMemo(() => {
    if (!activeDisaster) return []
    const disasterValid = hasCoordinates(activeDisaster)

    return teams.map(team => {
      const teamEq = equipment.filter(e => String(e.teamId) === String(team.id))
      const hasCoords = hasCoordinates(team)
      const dist = disasterValid && hasCoords ? distanceKm(activeDisaster, team) : null
      const avail = teamAvailable(team, availability)
      const capScore = capabilityScore(team, activeDisaster, teamEq)
      const capMatch = capabilityMatch(team, activeDisaster)

      return {
        ...team,
        hasCoordinates: hasCoords,
        distance: dist,
        available: avail,
        isOperational: avail && dist != null,
        capabilityScore: capScore,
        capability: capMatch
      }
    })
  }, [activeDisaster, teams, availability, equipment])

  const operationalTeams = useMemo(() => {
    const list = allMappedTeams.filter(t => t.isOperational)
    if (!teamSearch.trim()) return list
    const q = teamSearch.trim().toLowerCase()
    return list.filter(team => `${team.teamName} ${team.location} ${team.specialty} ${team.equipment}`.toLowerCase().includes(q))
  }, [allMappedTeams, teamSearch])

  const unavailableTeams = useMemo(() => {
    const list = allMappedTeams.filter(t => !t.isOperational)
    if (!teamSearch.trim()) return list
    const q = teamSearch.trim().toLowerCase()
    return list.filter(team => `${team.teamName} ${team.location} ${team.specialty} ${team.equipment}`.toLowerCase().includes(q))
  }, [allMappedTeams, teamSearch])

  // Compute candidate operational team ETAs instantly in memory without network overhead
  const candidateTeamsForEta = useMemo(() => {
    return [...operationalTeams]
      .filter(t => t.distance != null)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10)
  }, [operationalTeams])

  const teamEtas = useMemo(() => {
    if (!activeDisaster || !hasCoordinates(activeDisaster)) return {}
    const entries = candidateTeamsForEta.map(team => {
      const dist = team.distance != null ? team.distance : distanceKm(activeDisaster, team)
      const eta = dist != null ? Math.round((dist / 45.0) * 60.0) : null
      return [team.id, eta]
    })
    return Object.fromEntries(entries)
  }, [activeDisaster, candidateTeamsForEta])

  const rankedOperationalTeams = useMemo(() => {
    return [...operationalTeams].sort((a, b) => compareTeams(a, b, teamEtas))
  }, [operationalTeams, teamEtas])

  const displayedOperationalTeams = useMemo(() => {
    return rankedOperationalTeams.slice(0, 20)
  }, [rankedOperationalTeams])

  const sortedUnavailableTeams = useMemo(() => {
    return [...unavailableTeams].sort((a, b) => {
      const distA = a.distance ?? Infinity
      const distB = b.distance ?? Infinity
      return distA - distB
    })
  }, [unavailableTeams])

  const displayedUnavailableTeams = useMemo(() => {
    return sortedUnavailableTeams.slice(0, 15)
  }, [sortedUnavailableTeams])

  // Auto-select #1 recommended team when incident loads or operational teams change
  useEffect(() => {
    if (rankedOperationalTeams.length > 0) {
      if (!selectedTeamId || !allMappedTeams.some(t => String(t.id) === String(selectedTeamId))) {
        setSelectedTeamId(String(rankedOperationalTeams[0].id))
      }
    }
  }, [rankedOperationalTeams, selectedTeamId, allMappedTeams])

  const selectableTeams = displayedOperationalTeams
  const nearbyPointCount = allMappedTeams.filter(t => t.hasCoordinates).length
  const unavailableNearbyCount = sortedUnavailableTeams.length

  const equipmentRecords = currentTeam ? equipment.filter(item => String(item.teamId) === String(currentTeam.id)) : []
  const checkedMandatory = checklist.filter(item => item.mandatory && !item.checked)
  const missingMandatoryStock = checklist.filter(item => {
    if (!item.mandatory) return false
    const matches = matchingEquipmentRecords(item.label, equipmentRecords)
    const avail = matches.reduce((total, record) => total + Number(record.availableQuantity || 0), 0)
    return avail <= 0
  })

  function getRecommendationReason(team, unverifiedItemsCount) {
    if (!team) return ""
    const distText = team.distance != null ? `${team.distance.toFixed(1)} km` : "local area"
    const etaVal = Number(teamEtas[team.id])
    const etaText = Number.isFinite(etaVal) ? ` (${etaVal.toFixed(0)} min road travel time)` : ""

    if (unverifiedItemsCount > 0) {
      return `Recommended: Top-ranked operational team by proximity (${distText})${etaText}. Note: ${unverifiedItemsCount} required equipment item(s) unverified in recorded inventory.`
    }
    return `Recommended: Top-ranked operational team by proximity (${distText})${etaText} with verified capability and equipment readiness for this mission.`
  }

  const routeFailed = Boolean(routeError) || !routeSegments.length
  const primaryDestinationText = activeDisaster
    ? `${activeDisaster.location || activeDisaster.address || "Incident location"}${hasCoordinates(activeDisaster) ? ` · ${Number(activeDisaster.latitude).toFixed(5)}, ${Number(activeDisaster.longitude).toFixed(5)}` : " · coordinates missing"}`
    : "Select an incident"
  const routeDistanceTotal = routeSegments.reduce((total, segment) => total + routeDistance(segment.data), 0)
  const routeMinutesTotal = routeSegments.reduce((total, segment) => total + routeMinutes(segment.data), 0)
  const routeHasFallback = routeSegments.some(segment => segment.data?.fallback || segment.data?.routeStatus === "FALLBACK")
  const routeProfiles = ["TRUCK", "FIRE_TRUCK", "WATER_TANKER", "BUS"].includes(String(selectedVehicle?.vehicleType).toUpperCase())
    ? "driving-hgv" : "driving-car"

  const routeCalculationKey = useMemo(() => {
    if (!activeDisaster || !currentTeam || !selectedVehicle) return ""
    return `${currentTeam.id}:${Number(currentTeam.latitude).toFixed(4)},${Number(currentTeam.longitude).toFixed(4)}->${activeDisaster.id}:${Number(activeDisaster.latitude).toFixed(4)},${Number(activeDisaster.longitude).toFixed(4)}->${onwardDestination?.key || "none"}:${routeProfiles}`
  }, [activeDisaster, currentTeam, selectedVehicle, onwardDestination, routeProfiles])

  const routeCacheRef = useRef(new Map())

  useEffect(() => {
    let cancelled = false
    if (!routeCalculationKey) {
      setRouteSegments([])
      setRouteError("")
      setRouteLoading(false)
      return () => { cancelled = true }
    }

    if (!hasCoordinates(activeDisaster)) {
      setRouteError("Incident coordinates are missing. Correct the incident location before calculating a route.")
      return () => { cancelled = true }
    }
    if (!hasCoordinates(currentTeam)) {
      setRouteError("The selected team has no valid location coordinates; route calculation is unavailable.")
      return () => { cancelled = true }
    }

    // Instant return from in-memory cache if previously calculated
    if (routeCacheRef.current.has(routeCalculationKey)) {
      const cached = routeCacheRef.current.get(routeCalculationKey)
      setRouteSegments(cached.segments)
      setRouteError(cached.error || "")
      setRouteLoading(false)
      return () => { cancelled = true }
    }

    setRouteLoading(true)
    setRouteError("")

    const request = async (start, end) => {
      const legKey = `${Number(start.latitude).toFixed(4)},${Number(start.longitude).toFixed(4)}->${Number(end.latitude).toFixed(4)},${Number(end.longitude).toFixed(4)}:${routeProfiles}`
      if (routeCacheRef.current.has(legKey)) {
        return routeCacheRef.current.get(legKey)
      }
      const res = await routeApi.calculate({
        start: { latitude: Number(start.latitude), longitude: Number(start.longitude) },
        end: { latitude: Number(end.latitude), longitude: Number(end.longitude) },
        mode: "fastest", profile: routeProfiles, emergencyMode: true,
        avoidRoadClosures: true, alternativesCount: 0
      })
      routeCacheRef.current.set(legKey, res)
      return res
    }

    async function calculateRoutes() {
      try {
        // Parallel execution: calculate both legs concurrently
        const [firstResponse, onwardResponse] = await Promise.all([
          request(currentTeam, activeDisaster),
          onwardDestination ? request(activeDisaster, onwardDestination).catch(err => {
            console.warn("Onward leg failed:", err)
            return null
          }) : Promise.resolve(null)
        ])

        if (cancelled) return

        const firstPoints = routePoints(firstResponse?.data)
        if (!firstPoints.length) throw new Error("Routing provider returned no geometry for the incident leg.")
        const calculated = [{ label: "Team location → Incident", data: firstResponse.data, points: firstPoints, color: "#1672b8" }]

        if (onwardDestination && onwardResponse?.data) {
          const onwardPoints = routePoints(onwardResponse.data)
          if (onwardPoints.length) {
            calculated.push({ label: `Incident → ${onwardDestination.kind}`, data: onwardResponse.data, points: onwardPoints, color: "#d47724" })
          }
        }

        routeCacheRef.current.set(routeCalculationKey, { segments: calculated, error: "" })
        if (!cancelled) {
          setRouteSegments(calculated)
        }
      } catch (error) {
        if (!cancelled) {
          setRouteError(error.response?.data?.message || error.message || "Route provider failed. No route geometry is available.")
        }
      } finally {
        if (!cancelled) setRouteLoading(false)
      }
    }
    calculateRoutes()
    return () => { cancelled = true }
  }, [routeCalculationKey, activeDisaster, currentTeam, selectedVehicle, onwardDestination, routeProfiles])

  const mapLocations = [
    ...(hasCoordinates(activeDisaster) ? [{ ...activeDisaster, entityType: "DISASTER", entityId: activeDisaster.id, name: `INC-${activeDisaster.id} · ${activeDisaster.disasterType}`, markerColor: "red" }] : []),
    ...(hasCoordinates(currentTeam) ? [{ ...currentTeam, entityType: "RESCUE_TEAM", entityId: currentTeam.id, name: currentTeam.teamName, markerColor: "blue" }] : []),
    ...(onwardDestination ? [{ ...onwardDestination, entityType: "DESTINATION", entityId: onwardDestination.id, name: onwardDestination.name, markerColor: "green" }] : [])
  ]

  function selectIncident(id) {
    setSelectedIncidentId(id)
    setCreatedMission(null)
  }

  function toggleChecklist(id) {
    setChecklist(items => items.map(item => item.id === id ? { ...item, checked: !item.checked } : item))
  }

  function validateAssignment() {
    if (!activeDisaster) return "Select an incident."
    if (!hasCoordinates(activeDisaster)) return "The selected incident needs valid coordinates before route planning."
    if (!currentTeam) return "Select a nearby rescue team."
    if (!currentTeam.available && !includeUnavailable) return "The selected team is not available. Enable the admin override to continue."
    if (!selectedVehicle) return "Select an available vehicle belonging to the selected team."
    if (!routeSegments.length) return "Wait for a valid route before confirming this assignment."
    if ((checkedMandatory.length || missingMandatoryStock.length) && !criticalEquipmentAcknowledged) return "Acknowledge the missing mandatory equipment before continuing."
    return ""
  }

  function reviewAssignment() {
    const validation = validateAssignment()
    if (validation) {
      toast.error(validation)
      return
    }
    setShowConfirmation(true)
  }

  async function confirmAssignment() {
    const validation = validateAssignment()
    if (validation) {
      toast.error(validation)
      setShowConfirmation(false)
      return
    }
    setSubmitting(true)
    const dispatchPlan = {
      schemaVersion: 1,
      vehicleId: selectedVehicle.id,
      primaryDestination: {
        type: "INCIDENT",
        latitude: Number(activeDisaster.latitude),
        longitude: Number(activeDisaster.longitude),
        location: activeDisaster.location || activeDisaster.address || null
      },
      onwardDestination: onwardDestination ? {
        type: onwardDestination.kind.toUpperCase(), id: onwardDestination.id,
        name: onwardDestination.name, latitude: Number(onwardDestination.latitude), longitude: Number(onwardDestination.longitude)
      } : null,
      routes: routeSegments.map(segment => ({
        label: segment.label, provider: segment.data.provider || "unknown",
        fallback: Boolean(segment.data.fallback || segment.data.routeStatus === "FALLBACK"),
        distanceKm: routeDistance(segment.data), etaMinutes: routeMinutes(segment.data),
        geometry: segment.points
      })),
      equipmentChecklist: checklist.map(({ id, label, mandatory, checked }) => ({
        id, label, mandatory, checked,
        inventoryMatches: matchingEquipmentRecords(label, equipmentRecords)
          .map(record => ({ id: record.id, name: record.name, availableQuantity: record.availableQuantity }))
      }))
    }
    try {
      const response = await missionApi.create({
        title: `Emergency response: ${activeDisaster.disasterType} at ${activeDisaster.location || activeDisaster.address}`,
        missionType: "RESCUE",
        description: `Respond to incident INC-${activeDisaster.id} at the reported location.`,
        teamId: currentTeam.id,
        disasterId: activeDisaster.id,
        vehicleId: selectedVehicle.id,
        priority: activeDisaster.severity || "HIGH",
        instructions: missionInstructions.trim() || null,
        overrideUnavailable: !currentTeam.available && includeUnavailable,
        dispatchPlan: JSON.stringify(dispatchPlan)
      })
      setCreatedMission(response.data)
      setShowConfirmation(false)
      toast.success(`Mission ${response.data.missionCode} created and assigned.`)
      const [teamResponse, vehicleResponse, availabilityResponse, incidentResponse] = await Promise.allSettled([
        rescueTeamApi.getAll(), vehicleApi.getAll(), rescueTeamApi.getAvailabilityOverview(), disasterApi.getById(activeDisaster.id)
      ])
      if (teamResponse.status === "fulfilled") setTeams(apiRows(teamResponse.value))
      if (vehicleResponse.status === "fulfilled") setVehicles(apiRows(vehicleResponse.value))
      if (availabilityResponse.status === "fulfilled") setAvailability(apiRows(availabilityResponse.value))
      if (incidentResponse.status === "fulfilled") setDisasters(items => items.filter(item => String(item.id) !== String(activeDisaster.id)))
    } catch (error) {
      toast.error(error.response?.data?.message || "Mission assignment failed. The backend did not confirm success.")
    } finally {
      setSubmitting(false)
    }
  }

  const incidentTypes = [...new Set(disasters.map(item => item.disasterType).filter(Boolean))]

  return (
    <AppLayout title="Rescue Operations" subtitle="Mission coordination, team assignment and field tracking">
      <div className="headline">
        <div>
          <span className="badge success">{teams.length} TEAMS REGISTERED</span>
          <span>{teams.filter(team => teamAvailable(team, availability)).length} available · Live database sync</span>
        </div>
        <button className="btn" type="button" onClick={reviewAssignment} disabled={submitting}>Review Assignment</button>
      </div>

      <div className="workflow rescue-workflow">
        <span className={activeDisaster ? "done" : "active"}>1 <b>Incident</b></span><i />
        <span className={currentTeam ? "done" : activeDisaster ? "active" : ""}>2 <b>Select Team</b></span><i />
        <span className={selectedVehicle ? "done" : currentTeam ? "active" : ""}>3 <b>Vehicle</b></span><i />
        <span className={routeSegments.length ? "done" : selectedVehicle ? "active" : ""}>4 <b>Route & Gear</b></span><i />
        <span className={createdMission ? "done" : routeSegments.length && !checkedMandatory.length ? "active" : ""}>5 <b>Confirm</b></span>
      </div>

      {loadErrors.length > 0 && <div className="rescue-load-error" role="status">{loadErrors.join(" ")}</div>}
      {createdMission && <div className="toast rescue-created" role="status"><span>✓</span><div><strong>Mission {createdMission.missionCode} created</strong><p>Assigned to {createdMission.teamName}. Status: {createdMission.status}.</p></div><button type="button" onClick={() => setCreatedMission(null)}>×</button></div>}

      <div className="assignment-grid rescue-assignment-grid" id="rescue-mission-workflow">
        <div>
          <section className="card mission-incident">
            <div className="card-title">
              <div><h2>{activeDisaster ? `Mission for INC-${activeDisaster.id} · ${activeDisaster.disasterType}` : "Select an incident"}</h2>
                {activeDisaster && <p>{activeDisaster.status?.replaceAll("_", " ") || "Status unknown"} · Reported {activeDisaster.date ? new Date(activeDisaster.date).toLocaleString() : "time not recorded"}</p>}
              </div>
              {activeDisaster && <span className={`badge ${String(activeDisaster.severity).toUpperCase() === "CRITICAL" ? "danger" : "warning"}`}>{activeDisaster.severity || "Unrated"}</span>}
            </div>

            <div className="rescue-incident-quick-select">
              <label htmlFor="incident-select-dropdown">Select Incident Dropdown</label>
              <select
                id="incident-select-dropdown"
                value={selectedIncidentId}
                onChange={event => selectIncident(event.target.value)}
              >
                <option value="">-- Choose an incident --</option>
                {disasters.map(item => (
                  <option key={item.id} value={item.id}>
                    INC-{item.id} · {item.disasterType} ({item.severity || "Unrated"}) - {item.location || item.address || "Location unspecified"}
                  </option>
                ))}
              </select>
            </div>

            <div className="rescue-incident-search-bar">
              <label className="search rescue-incident-search">
                <span className="icon" aria-hidden="true">⌕</span>
                <input
                  value={incidentSearch}
                  onChange={event => setIncidentSearch(event.target.value)}
                  placeholder="Search incident ID, type (flood, earthquake...), city, severity or status..."
                />
                {incidentSearch && (
                  <button
                    type="button"
                    className="rescue-search-clear"
                    onClick={() => setIncidentSearch("")}
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    ✕
                  </button>
                )}
              </label>
            </div>

            <div className="rescue-filter-pills">
              {[
                { key: "ALL", label: "All" },
                { key: "CRITICAL", label: "Critical" },
                { key: "HIGH", label: "High" },
                { key: "IN_PROGRESS", label: "In Progress" },
                { key: "PENDING", label: "Pending" }
              ].map(pill => (
                <button
                  key={pill.key}
                  type="button"
                  className={`rescue-filter-pill ${incidentFilter === pill.key ? "active" : ""}`}
                  onClick={() => setIncidentFilter(pill.key)}
                >
                  {pill.label}
                </button>
              ))}
              <span className="rescue-incident-count">
                {filteredDisasters.length} of {disasters.length} incidents
              </span>
            </div>

            {loading ? <div className="empty-state">Loading incidents and response resources…</div> : filteredDisasters.length === 0 ? (
              <div className="empty-state">
                No incidents match the search "{incidentSearch}".
                {incidentSearch && (
                  <div style={{ marginTop: 6 }}>
                    <button
                      type="button"
                      className="btn secondary"
                      style={{ padding: "4px 8px", fontSize: 10 }}
                      onClick={() => { setIncidentSearch(""); setIncidentFilter("ALL") }}
                    >
                      Reset Filters
                    </button>
                  </div>
                )}
              </div>
            ) : <div className="rescue-incident-list">
              {filteredDisasters.map(disaster => {
                const isSelected = String(selectedIncidentId) === String(disaster.id)
                return (
                  <button
                    type="button"
                    key={disaster.id}
                    className={`rescue-incident-choice ${isSelected ? "selected" : ""}`}
                    onClick={() => selectIncident(String(disaster.id))}
                  >
                    <span>
                      <div className="rescue-incident-title-row">
                        <strong>INC-{disaster.id} · {disaster.disasterType}</strong>
                        {isSelected && <span className="success-pill">✓ SELECTED</span>}
                      </div>
                      <small>{disaster.location || disaster.address || "Location not reported"}</small>
                      <small>{disaster.status?.replaceAll("_", " ") || "Status unknown"} · Reported {disaster.date ? new Date(disaster.date).toLocaleString() : "time unavailable"}</small>
                    </span>
                    <span className={`badge ${String(disaster.severity).toUpperCase() === "CRITICAL" ? "danger" : "warning"}`}>{disaster.severity || "Unrated"}</span>
                  </button>
                )
              })}
            </div>}
            {activeDisaster && <div className="mission-data rescue-incident-summary">
              <span>Location<b>{activeDisaster.location || activeDisaster.address || "Not reported"}</b></span>
              <span>Coordinates<b>{hasCoordinates(activeDisaster) ? `${Number(activeDisaster.latitude).toFixed(5)}, ${Number(activeDisaster.longitude).toFixed(5)}` : "Missing; correction required"}</b></span>
              <span>Primary destination<b>Selected incident</b></span>
            </div>}
          </section>

          <section className="card rescue-route-card">
            <div className="card-title"><div><h2>Incident-first route</h2><p>Team location → selected incident{onwardDestination ? ` → ${onwardDestination.name}` : ""}</p></div><span className={`badge ${routeHasFallback ? "warning" : routeSegments.length ? "success" : "neutral"}`}>{routeLoading ? "CALCULATING" : routeHasFallback ? "STRAIGHT-LINE FALLBACK" : routeSegments.length ? "ROUTE GEOMETRY" : "ROUTE REQUIRED"}</span></div>
            {routeError && <div className="rescue-inline-warning" role="status">{routeError}</div>}
            {routeSegments.length > 0 && <div className="rescue-route-leg-list">{routeSegments.map(segment => <div className="rescue-route-leg" key={segment.label}><strong>{segment.label}</strong><span>{routeDistance(segment.data).toFixed(1)} km · {routeMinutes(segment.data).toFixed(0)} min · {segment.data.provider || "Provider unavailable"}</span>{(segment.data.fallback || segment.data.routeStatus === "FALLBACK") && <small>Explicit straight-line estimate; this is not a road-following route.</small>}</div>)}</div>}
            <LiveMap locations={mapLocations} center={hasCoordinates(activeDisaster) ? [Number(activeDisaster.latitude), Number(activeDisaster.longitude)] : [20.5937, 78.9629]} zoom={hasCoordinates(activeDisaster) ? 12 : 5} height="360px" clusterEnabled={false} selectedLocationId={activeDisaster ? `DISASTER-${activeDisaster.id}` : null} routeSegments={routeSegments} />
          </section>

          <div className="section-heading rescue-section-heading">
            <div>
              <h2>Nearby rescue teams ({displayedOperationalTeams.length}{rankedOperationalTeams.length > displayedOperationalTeams.length ? ` of ${rankedOperationalTeams.length}` : ""})</h2>
              <p>Top {displayedOperationalTeams.length} teams ranked by proximity, capability compatibility, and travel time</p>
            </div>
            <label className="search"><span className="icon" aria-hidden="true">⌕</span><input placeholder="Search teams…" value={teamSearch} onChange={event => setTeamSearch(event.target.value)} /></label>
          </div>
          {activeDisaster && !hasCoordinates(activeDisaster) && <div className="rescue-inline-warning">This incident has no valid coordinates. Ask an administrator to correct its location before dispatch.</div>}
          {nearbyPointCount === 0 && activeDisaster && hasCoordinates(activeDisaster) && <div className="empty-state">No rescue teams with valid coordinates are available for nearby ranking.</div>}
          {unavailableNearbyCount > 0 && <label className="rescue-override"><input type="checkbox" checked={includeUnavailable} onChange={event => setIncludeUnavailable(event.target.checked)} /> Include unavailable nearby teams ({unavailableNearbyCount}) (admin override)</label>}
          {displayedOperationalTeams.map((team, index) => {
            const isSelected = String(selectedTeamId) === String(team.id)
            const teamEquipment = equipment.filter(item => String(item.teamId) === String(team.id))
            const vehiclesForTeam = vehicles.filter(item => String(item.teamId) === String(team.id) && String(item.status).toUpperCase() === "AVAILABLE")
            const capabilityNames = [team.specialty, team.equipment, team.vehicles].filter(Boolean).join(" · ") || "Capabilities not recorded"
            const isRecommended = index === 0
            const etaVal = Number(teamEtas[team.id])
            const etaText = Number.isFinite(etaVal) ? `${etaVal.toFixed(0)} min` : "Unavailable"
            const distanceText = team.distance != null ? `${team.distance.toFixed(1)} km` : "No coords"
            const statusUpper = String(team.status || "").toUpperCase()
            const badgeClass = statusUpper === "AVAILABLE" ? "success" : "warning"

            return (
              <section
                key={team.id}
                className={`card team-card rescue-team-card ${isSelected ? "selected" : ""}`}
                onClick={() => setSelectedTeamId(String(team.id))}
              >
                <div className="rescue-card-select">
                  <input
                    type="radio"
                    name="rescue-team"
                    checked={isSelected}
                    onChange={() => setSelectedTeamId(String(team.id))}
                    aria-label={`Select ${team.teamName}`}
                  />
                </div>
                <span className="team-logo">{team.teamName?.charAt(0) || "T"}</span>
                <div className="team-info">
                  <div className="team-info-header">
                    <h3>{team.teamName}</h3>
                    {isRecommended && <span className="badge success">RECOMMENDED</span>}
                  </div>
                  <p>{team.location || "Location not recorded"} · {team.memberCount ?? "?"} members · {availability.find(item => String(item.teamId) === String(team.id))?.availableMembers ?? "?"} available</p>
                  <div className="skill-chips">
                    <span className="badge">{capabilityNames}</span>
                    <span className="badge">{vehiclesForTeam.length} available vehicles</span>
                    <span className="badge">{teamEquipment.length} equipment records</span>
                  </div>
                  {isRecommended && (
                    <small className="rescue-recommendation-reason">
                      {getRecommendationReason(team, missingMandatoryStock.length)}
                    </small>
                  )}
                </div>
                <div className="rescue-card-metrics">
                  <div className="rescue-metric-cell">
                    <span className="rescue-metric-label">DISTANCE</span>
                    <strong className="rescue-metric-val">{distanceText}</strong>
                  </div>
                  <div className="rescue-metric-cell">
                    <span className="rescue-metric-label">EST. ETA</span>
                    <strong className="rescue-metric-val">{etaText}</strong>
                  </div>
                  <div className="rescue-metric-cell status-cell">
                    <span className={`badge ${badgeClass}`}>{team.status || "Status unknown"}</span>
                  </div>
                </div>
              </section>
            )
          })}
          {displayedOperationalTeams.length === 0 && activeDisaster && hasCoordinates(activeDisaster) && nearbyPointCount > 0 && <div className="empty-state">No available located teams match this search. Enable the admin override to include unavailable teams.</div>}

          {includeUnavailable && displayedUnavailableTeams.length > 0 && (
            <div className="rescue-unavailable-group">
              <div className="rescue-unavailable-header">
                <h4>Unavailable Teams ({displayedUnavailableTeams.length}{sortedUnavailableTeams.length > displayedUnavailableTeams.length ? ` of ${sortedUnavailableTeams.length}` : ""})</h4>
                <span>Admin override enabled · Secondary dispatch option only</span>
              </div>
              {displayedUnavailableTeams.map(team => {
                const isSelected = String(selectedTeamId) === String(team.id)
                const teamEquipment = equipment.filter(item => String(item.teamId) === String(team.id))
                const vehiclesForTeam = vehicles.filter(item => String(item.teamId) === String(team.id) && String(item.status).toUpperCase() === "AVAILABLE")
                const capabilityNames = [team.specialty, team.equipment, team.vehicles].filter(Boolean).join(" · ") || "Capabilities not recorded"
                const etaVal = Number(teamEtas[team.id])
                const etaText = Number.isFinite(etaVal) ? `${etaVal.toFixed(0)} min` : "Unavailable"
                const distanceText = team.distance != null ? `${team.distance.toFixed(1)} km` : "No coords"


                return (
                  <section
                    key={team.id}
                    className={`card team-card rescue-team-card is-unavailable ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedTeamId(String(team.id))}
                  >
                    <div className="rescue-card-select">
                      <input
                        type="radio"
                        name="rescue-team"
                        checked={isSelected}
                        onChange={() => setSelectedTeamId(String(team.id))}
                        aria-label={`Select ${team.teamName}`}
                      />
                    </div>
                    <span className="team-logo">{team.teamName?.charAt(0) || "T"}</span>
                    <div className="team-info">
                      <div className="team-info-header">
                        <h3>{team.teamName}</h3>
                      </div>
                      <p>{team.location || "Location not recorded"} · {team.memberCount ?? "?"} members · {availability.find(item => String(item.teamId) === String(team.id))?.availableMembers ?? "?"} available</p>
                      <div className="skill-chips">
                        <span className="badge">{capabilityNames}</span>
                        <span className="badge">{vehiclesForTeam.length} available vehicles</span>
                        <span className="badge">{teamEquipment.length} equipment records</span>
                      </div>
                    </div>
                    <div className="rescue-card-metrics">
                      <div className="rescue-metric-cell">
                        <span className="rescue-metric-label">DISTANCE</span>
                        <strong className="rescue-metric-val">{distanceText}</strong>
                      </div>
                      <div className="rescue-metric-cell">
                        <span className="rescue-metric-label">EST. ETA</span>
                        <strong className="rescue-metric-val">{etaText}</strong>
                      </div>
                      <div className="rescue-metric-cell status-cell">
                        <span className="badge neutral">{team.status || "Status unknown"}</span>
                      </div>
                    </div>
                  </section>
                )
              })}
            </div>
          )}
        </div>

        <aside>
          <section className="card assignment-summary rescue-assignment-summary">
            <div className="card-title"><div><h2>Assignment details</h2><p>{currentTeam ? `Configure ${currentTeam.teamName}` : "Select an incident and available team"}</p></div></div>
            <div className="rescue-form-field"><label>Primary destination <span>*</span></label><div className="rescue-readonly-field">{primaryDestinationText}</div><small>Mission destination defaults to the selected incident coordinates.</small></div>
            <div className="rescue-form-field"><label htmlFor="rescue-vehicle">Vehicle <span>*</span></label><select id="rescue-vehicle" value={selectedVehicleId} onChange={event => setSelectedVehicleId(event.target.value)} disabled={!currentTeam}>
              <option value="">Select an available team vehicle</option>{availableVehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.vehicleType} · {vehicle.model || vehicle.registrationNumber} · {vehicle.registrationNumber}</option>)}
            </select><small>{currentTeam ? availableVehicles.length ? `Showing actual available vehicles for ${currentTeam.teamName}.` : "No available vehicle records match this incident type and team." : "Select a team first."}</small></div>
            <div className="rescue-form-field"><label htmlFor="rescue-onward">Optional onward hospital / shelter</label><select id="rescue-onward" value={onwardValue} onChange={event => setOnwardValue(event.target.value)} disabled={!routeSegments.length && !selectedVehicle}>
              <option value="">None; stop at incident</option>{onwardDestinations.map(destination => <option key={destination.key} value={destination.key}>{destination.name} · {destination.kind}</option>)}
            </select><small>Creates a separate second route leg; does not replace the incident destination.</small></div>

            <span className="label">Equipment checklist</span>
            {!activeDisaster ? (
              <div className="empty-state">Select an incident to load its equipment checklist.</div>
            ) : checklist.length === 0 ? (
              <div className="empty-state">No equipment checklist for this incident type.</div>
            ) : (
              <>
                {checklist.map(item => {
                  const matches = matchingEquipmentRecords(item.label, equipmentRecords)
                  const matchCount = matches.reduce((total, record) => total + Number(record.availableQuantity || 0), 0)

                  let statusText = ""
                  let statusClass = ""
                  if (!currentTeam) {
                    statusText = "Select a team to verify inventory"
                    statusClass = "unverified"
                  } else if (matches.length > 0 && matchCount > 0) {
                    statusText = `✓ Confirmed available (${matchCount} units in team inventory)`
                    statusClass = "confirmed-available"
                  } else if (matches.length > 0 && matchCount === 0) {
                    statusText = "⚠ Confirmed depleted (inventory recorded, 0 units currently available)"
                    statusClass = "confirmed-missing"
                  } else {
                    statusText = "? Unverified (no matching team inventory record)"
                    statusClass = "unverified"
                  }

                  return (
                    <label className="checkline rescue-checkline" key={item.id}>
                      <input type="checkbox" checked={item.checked} onChange={() => toggleChecklist(item.id)} />
                      <span>
                        <div>
                          {item.label}
                          {item.mandatory && <b className="rescue-required-label">Required</b>}
                        </div>
                        <small>{teamCapabilityForItem(currentTeam, item.label)}</small>
                        <small className={statusClass}>{statusText}</small>
                      </span>
                    </label>
                  )
                })}
                {checkedMandatory.length > 0 && <div className="rescue-inline-warning">Required checklist items remain unchecked: {checkedMandatory.map(item => item.label).join(", ")}</div>}
                {missingMandatoryStock.length > 0 && <div className="rescue-inline-warning">No available matching team inventory is recorded for: {missingMandatoryStock.map(item => item.label).join(", ")}</div>}
                {(checkedMandatory.length > 0 || missingMandatoryStock.length > 0) && <label className="rescue-override rescue-checklist-override"><input type="checkbox" checked={criticalEquipmentAcknowledged} onChange={event => setCriticalEquipmentAcknowledged(event.target.checked)} /> I acknowledge the missing required equipment and authorize proceeding without it.</label>}
                <small className="rescue-inventory-note">Checklist selection is saved with the mission. Inventory matches are informational; checklist items are not reserved or marked deployed.</small>
              </>
            )}


            <div className="instructions"><span>Mission instructions (optional)</span><textarea rows="4" value={missionInstructions} onChange={event => setMissionInstructions(event.target.value)} placeholder="Add access instructions, contacts, hazards or field coordination notes." /></div>

            <div className="eta-box"><span>Calculated route summary</span>{routeLoading ? <strong>Calculating route…</strong> : routeSegments.length ? <><strong>{routeDistanceTotal.toFixed(1)} km · {routeMinutesTotal.toFixed(0)} min</strong><small>{routeHasFallback ? "Straight-line fallback, not road routing" : "Provider-returned route geometry"}</small></> : <><strong>Unavailable</strong><small>{routeError || "Select incident, team and vehicle to calculate."}</small></>}</div>
            <button className="btn" type="button" onClick={reviewAssignment} disabled={submitting || routeLoading || !routeSegments.length}>Review & Confirm Assignment →</button>
            <small className="approval">Assignment requires explicit administrator confirmation and a successful backend response.</small>
          </section>
        </aside>
      </div>

      {showConfirmation && <div className="rescue-confirm-backdrop" role="presentation"><section className="card rescue-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="rescue-confirm-title">
        <h2 id="rescue-confirm-title">Review mission assignment</h2>
        <p>Confirm the following dispatch details before sending this assignment.</p>
        <dl className="rescue-confirm-facts">
          <div><dt>Incident</dt><dd>INC-{activeDisaster?.id} · {activeDisaster?.disasterType} · {activeDisaster?.location || activeDisaster?.address}</dd></div>
          <div><dt>Primary destination</dt><dd>{primaryDestinationText}</dd></div>
          <div><dt>Team</dt><dd>{currentTeam?.teamName} · {currentTeam?.status}</dd></div>
          <div><dt>Vehicle</dt><dd>{selectedVehicle?.vehicleType} · {selectedVehicle?.model || selectedVehicle?.registrationNumber}</dd></div>
          <div><dt>Route legs</dt><dd>{routeSegments.map(segment => `${segment.label}: ${routeDistance(segment.data).toFixed(1)} km / ${routeMinutes(segment.data).toFixed(0)} min${segment.data.fallback ? " (straight-line fallback)" : ""}`).join("; ")}</dd></div>
          <div><dt>Checklist</dt><dd>{checklist.filter(item => item.checked).map(item => item.label).join(", ") || "None selected"}</dd></div>
            {onwardDestination && <div><dt>Onward destination</dt><dd>{onwardDestination.kind}: {onwardDestination.name}</dd></div>}
          <div><dt>Instructions</dt><dd>{missionInstructions.trim() || "None"}</dd></div>
        </dl>
        <div className="rescue-confirm-actions"><button type="button" className="btn secondary" onClick={() => setShowConfirmation(false)} disabled={submitting}>Back to edit</button><button type="button" className="btn" onClick={confirmAssignment} disabled={submitting}>{submitting ? "Submitting…" : "Confirm and assign"}</button></div>
      </section></div>}
    </AppLayout>
  )
}
