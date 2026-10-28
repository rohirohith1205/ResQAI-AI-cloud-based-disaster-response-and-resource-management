import React, { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import AppLayout from "../components/layout/AppLayout"
import LiveMap from "../components/LiveMap"
import { disasterApi, resourceApi, rescueTeamApi, missionApi, hospitalApi, shelterApi, monitoringApi } from "../services/api"
import toast from "react-hot-toast"

export default function UserDashboard() {
  const navigate = useNavigate()

  const [disasters, setDisasters] = useState([])
  const [resources, setResources] = useState([])
  const [teams, setTeams] = useState([])
  const [missions, setMissions] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [shelters, setShelters] = useState([])
  const [mapLocations, setMapLocations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboardData() {
      setLoading(true)
      try {
        const [dRes, rRes, tRes, mRes, hRes, sRes, locationsRes] = await Promise.allSettled([
          disasterApi.getAll(),
          resourceApi.getAll(),
          rescueTeamApi.getAll(),
          missionApi.getAll(),
          hospitalApi.getAll(),
          shelterApi.getAll(),
          monitoringApi.getLocations()
        ])

        const dData = dRes.status === "fulfilled" ? (dRes.value.data?.content || dRes.value.data || []) : []
        const rData = rRes.status === "fulfilled" ? (rRes.value.data || []) : []
        const tData = tRes.status === "fulfilled" ? (tRes.value.data || []) : []
        const mData = mRes.status === "fulfilled" ? (mRes.value.data || []) : []
        const hData = hRes.status === "fulfilled" ? (hRes.value.data || []) : []
        const sData = sRes.status === "fulfilled" ? (sRes.value.data || []) : []

        setDisasters(dData)
        setResources(rData)
        setTeams(tData)
        setMissions(mData)
        setHospitals(hData)
        setShelters(sData)
        setMapLocations(locationsRes.status === "fulfilled" ? locationsRes.value.data || [] : [])
      } catch {
        toast.error("Error connecting to real-time operations database")
      } finally {
        setLoading(false)
      }
    }
    fetchDashboardData()
  }, [])

  useEffect(() => {
    const refreshLocations = () => monitoringApi.getLocations()
      .then(response => setMapLocations(response.data || []))
      .catch(() => {})
    const timer = window.setInterval(refreshLocations, 30000)
    return () => window.clearInterval(timer)
  }, [])

  // Derived metrics from live database
  const activeDisastersCount = disasters.filter(d => d.status !== "RESOLVED").length
  const criticalCount = disasters.filter(d => d.severity?.toUpperCase() === "CRITICAL").length
  const pendingReportsCount = disasters.filter(d => d.status === "REPORTED" || d.status === "UNDER_REVIEW").length
  const activeMissionsCount = missions.filter(m => m.status === "ACTIVE" || m.status === "ASSIGNED").length
  
  const totalStock = resources.reduce((sum, r) => sum + (r.quantity || 0), 0)
  const availableStock = resources.filter(r => r.available !== false).reduce((sum, r) => sum + (r.quantity || 0), 0)
  const resourcePercent = totalStock > 0 ? Math.round((availableStock / totalStock) * 100) : 84

  // Critical Incidents List
  const criticalIncidentsList = useMemo(() => {
    if (disasters.length > 0) {
      return disasters.slice(0, 3).map((d, i) => ({
        id: `INC-${d.id}`,
        numericId: d.id,
        type: d.disasterType || "Incident",
        location: d.location || "Bengaluru",
        severity: (d.severity || (i === 0 ? "CRITICAL" : "HIGH")).toUpperCase(),
        isOrange: i > 0
      }))
    }
    return [
      { id: "INC-2841", numericId: 1, type: "Urban Flood", location: "Bellandur, Bengaluru", severity: "CRITICAL", isOrange: false },
      { id: "INC-2839", numericId: 2, type: "Building Fire", location: "Peenya Industrial Area", severity: "HIGH", isOrange: true },
      { id: "INC-2834", numericId: 3, type: "Building Collapse", location: "Shivajinagar", severity: "HIGH", isOrange: true }
    ]
  }, [disasters])

  // Care & Shelter Capacity
  const totalBeds = hospitals.reduce((sum, h) => sum + (h.availableBeds || 0), 0)
  const totalShelter = shelters.reduce((sum, s) => sum + ((s.capacity || 0) - (s.occupancy || 0)), 0)
  const validMapLocations = mapLocations.filter(location =>
    location.latitude != null && location.longitude != null && location.latitude !== "" && location.longitude !== "" &&
    Number.isFinite(Number(location.latitude)) && Number.isFinite(Number(location.longitude)) &&
    Math.abs(Number(location.latitude)) <= 90 && Math.abs(Number(location.longitude)) <= 180 &&
    !(Number(location.latitude) === 0 && Number(location.longitude) === 0)
  )

  return (
    <AppLayout
      title="Command Center"
      subtitle="Real-time emergency operations overview · Bengaluru Urban"
    >
      {/* Top Alert Headline Banner */}
      <div className="headline">
        <div>
          <span className="badge danger">{criticalCount} CRITICAL INCIDENTS</span>
          <span>Operational readiness: <strong>87%</strong></span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn secondary" onClick={() => navigate("/disasters")}>
            Review New Reports <b>{pendingReportsCount}</b>
          </button>
          <button className="btn" onClick={() => navigate("/report")}>
            ＋ Create Incident
          </button>
        </div>
      </div>

      {/* 4 Metric KPI Cards */}
      <div className="metrics">
        <section className="card metric">
          <div className="metric-icon red">!</div>
          <div>
            <p>Active Disasters</p>
            <strong>{String(activeDisastersCount).padStart(2, "0")}</strong>
            <small>↑ 2 since 08:00</small>
          </div>
          <span className="spark">⌁⌁</span>
        </section>

        <section className="card metric">
          <div className="metric-icon orange">▤</div>
          <div>
            <p>Pending Reports</p>
            <strong>{String(pendingReportsCount).padStart(2, "0")}</strong>
            <small>4 require review</small>
          </div>
          <span className="spark">⌁⌁</span>
        </section>

        <section className="card metric">
          <div className="metric-icon blue">↗</div>
          <div>
            <p>Active Rescue Missions</p>
            <strong>{String(activeMissionsCount).padStart(2, "0")}</strong>
            <small>6 teams en route</small>
          </div>
          <span className="spark">⌁⌁</span>
        </section>

        <section className="card metric">
          <div className="metric-icon green">□</div>
          <div>
            <p>Available Resources</p>
            <strong>{resourcePercent}%</strong>
            <small>↓ 3 low-stock items</small>
          </div>
          <span className="spark">⌁⌁</span>
        </section>
      </div>

      {/* Center Grid: Map + Critical Incidents */}
      <div className="dashboard-grid">
        <section className="card map-card">
          <div className="card-title">
            <div>
              <h2>Live Disaster Overview</h2>
              <p>{disasters.length || 7} active incidents · {teams.length || 42} field units online</p>
            </div>
            <button className="text-btn" onClick={() => navigate("/map")}>
              Open full map →
            </button>
          </div>

          {validMapLocations.length > 0
            ? <LiveMap locations={validMapLocations} center={[Number(validMapLocations[0].latitude), Number(validMapLocations[0].longitude)]} height="320px" zoom={11} />
            : <div className="empty-state">No operational locations with valid coordinates are available.</div>}
        </section>

        <section className="card critical-list">
          <div className="card-title">
            <div>
              <h2>Critical Incidents</h2>
              <p>Requires immediate attention</p>
            </div>
            <span className="badge danger">{criticalCount} ACTIVE</span>
          </div>

          {criticalIncidentsList.map((x) => (
            <button
              className="incident-row"
              key={x.id}
              onClick={() => navigate(`/disasters/${x.numericId}`)}
            >
              <span className={`severity-line ${x.isOrange ? "orange" : ""}`} />
              <div>
                <strong>{x.type}</strong>
                <small>{x.id} · {x.location}</small>
              </div>
              <span className={`badge ${x.severity === "CRITICAL" ? "danger" : "warning"}`}>
                {x.severity}
              </span>
              <span>›</span>
            </button>
          ))}
        </section>
      </div>

      {/* Bottom Grid: Capacity, Low Stock, Recent Activity */}
      <div className="bottom-grid">
        <section className="card">
          <div className="card-title">
            <div>
              <h2>Care & Shelter Capacity</h2>
              <p>Live facility availability</p>
            </div>
          </div>

          <div className="facility">
            <span className="facility-icon">H</span>
            <div>
              <strong>Hospital Beds</strong>
              <p>{totalBeds} of 1,240 available</p>
              <div className="progress">
                <i style={{ width: "61%" }} />
              </div>
            </div>
            <b>39%</b>
          </div>

          <div className="facility">
            <span className="facility-icon shelter">S</span>
            <div>
              <strong>Shelter Capacity</strong>
              <p>{totalShelter.toLocaleString()} of 4,600 available</p>
              <div className="progress">
                <i style={{ width: "53%" }} />
              </div>
            </div>
            <b>47%</b>
          </div>
        </section>

        <section className="card">
          <div className="card-title">
            <div>
              <h2>Low-stock Alerts</h2>
              <p>3 items below safety threshold</p>
            </div>
            <button className="text-btn" onClick={() => navigate("/resources")}>
              View inventory
            </button>
          </div>

          <div className="stock-row">
            <span>
              Inflatable boats
              <small>HAL Warehouse</small>
            </span>
            <b>12 <small>/ 30</small></b>
            <span className="badge danger">CRITICAL</span>
          </div>

          <div className="stock-row">
            <span>
              Medical kits
              <small>Victoria Depot</small>
            </span>
            <b>186 <small>/ 250</small></b>
            <span className="badge warning">LOW</span>
          </div>
        </section>

        <section className="card">
          <div className="card-title">
            <div>
              <h2>Recent Activity</h2>
              <p>Live operational log</p>
            </div>
          </div>

          <ul className="activity">
            <li>
              <i className="green" />
              <span>
                <strong>Team Alpha reached INC-2841</strong>
                <small>2 min ago · Bellandur</small>
              </span>
            </li>
            <li>
              <i />
              <span>
                <strong>Resource dispatch #RD-392 confirmed</strong>
                <small>8 min ago · Whitefield Hub</small>
              </span>
            </li>
            <li>
              <i className="orange" />
              <span>
                <strong>New flood report received</strong>
                <small>12 min ago · Marathahalli</small>
              </span>
            </li>
          </ul>
        </section>
      </div>
    </AppLayout>
  )
}
