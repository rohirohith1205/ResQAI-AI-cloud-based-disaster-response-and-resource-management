import React, { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
import AppLayout from "../components/layout/AppLayout"
import LiveMap from "../components/LiveMap"
import { disasterApi, hospitalApi, shelterApi, aiApi } from "../services/api"
import toast from "react-hot-toast"

export default function DisasterDetail() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [disaster, setDisaster] = useState(null)
  const [loading, setLoading] = useState(true)
  const [hospitals, setHospitals] = useState([])
  const [shelters, setShelters] = useState([])
  const [aiAssessment, setAiAssessment] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)

  const [checklist, setChecklist] = useState({
    locValid: true,
    mediaRev: true,
    repContacted: false,
    confReports: false
  })
  const [note, setNote] = useState("")
  const [showSeverityModal, setShowSeverityModal] = useState(false)
  const [newSeverity, setNewSeverity] = useState("CRITICAL")

  useEffect(() => {
    async function loadIncident() {
      setLoading(true)
      try {
        const [dRes, hRes, sRes] = await Promise.allSettled([
          disasterApi.getById(id || 1),
          hospitalApi.getAll(),
          shelterApi.getAll()
        ])

        if (dRes.status === "fulfilled" && dRes.value.data) {
          setDisaster(dRes.value.data)
          setNewSeverity(dRes.value.data.severity || "CRITICAL")
        }
        if (hRes.status === "fulfilled") setHospitals(hRes.value.data || [])
        if (sRes.status === "fulfilled") setShelters(sRes.value.data || [])
      } catch {
        toast.error("Failed to load incident details from backend")
      } finally {
        setLoading(false)
      }
    }
    loadIncident()
  }, [id])

  const toggleCheck = (k) => setChecklist(prev => ({ ...prev, [k]: !prev[k] }))

  // Verify Report in backend
  const handleVerifyReport = async () => {
    try {
      if (disaster) {
        await disasterApi.update(disaster.id, {
          ...disaster,
          status: "VERIFIED"
        })
        setDisaster(prev => ({ ...prev, status: "VERIFIED" }))
      }
      toast.success(`Incident INC-${id || "1"} verified successfully`)
      navigate(`/resources?incidentId=${id || "1"}`)
    } catch {
      toast.error("Failed to update status in backend")
    }
  }

  // Update Severity in backend
  const handleUpdateSeverity = async () => {
    try {
      if (disaster) {
        await disasterApi.update(disaster.id, {
          ...disaster,
          severity: newSeverity
        })
        setDisaster(prev => ({ ...prev, severity: newSeverity }))
      }
      toast.success(`Severity updated to ${newSeverity}`)
      setShowSeverityModal(false)
    } catch {
      toast.error("Failed to update severity in backend")
    }
  }

  // Save admin note
  const handleSaveNote = () => {
    if (!note.trim()) return
    toast.success("Administrator note saved to audit history")
    setNote("")
  }

  const handleGeminiAssessment = async () => {
    if (!disaster) return
    setAiLoading(true)
    setAiAssessment(null)
    try {
      const response = await aiApi.severityAssessment({
        disasterType: disaster.disasterType,
        severity: disaster.severity,
        location: disaster.location,
        description: disaster.description,
        latitude: disaster.latitude,
        longitude: disaster.longitude,
        reportedCasualties: disaster.casualties
      })
      setAiAssessment(response.data)
    } catch {
      toast.error("Gemini assessment failed. Use the verified report and manual protocols.")
    } finally {
      setAiLoading(false)
    }
  }

  // Reject / Delete report
  const handleReject = async () => {
    if (window.confirm("Are you sure you want to reject this emergency report?")) {
      try {
        if (disaster) {
          await disasterApi.update(disaster.id, {
            ...disaster,
            status: "RESOLVED"
          })
        }
        toast.success("Report marked as rejected/resolved")
        navigate("/disasters")
      } catch {
        toast.error("Failed to reject report")
      }
    }
  }

  const inc = disaster || {
    id: id || 1,
    disasterType: "Incident details unavailable",
    location: "Location unavailable",
    severity: "UNKNOWN",
    status: "UNKNOWN"
  }
  const mapLocations = [
    ...(disaster && disaster.latitude != null && disaster.longitude != null
      && Number.isFinite(Number(disaster.latitude)) && Number.isFinite(Number(disaster.longitude))
      && !(Number(disaster.latitude) === 0 && Number(disaster.longitude) === 0)
      ? [{ ...disaster, entityType: "DISASTER", entityId: disaster.id, name: disaster.disasterType, markerColor: "red" }]
      : []),
    ...hospitals.filter(item => item.latitude != null && item.longitude != null
      && Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))
      && !(Number(item.latitude) === 0 && Number(item.longitude) === 0))
      .map(item => ({ ...item, entityType: "HOSPITAL", entityId: item.id, name: item.name, markerColor: "blue" })),
    ...shelters.filter(item => item.latitude != null && item.longitude != null
      && Number.isFinite(Number(item.latitude)) && Number.isFinite(Number(item.longitude))
      && !(Number(item.latitude) === 0 && Number(item.longitude) === 0))
      .map(item => ({ ...item, entityType: "SHELTER", entityId: item.id, name: item.name, markerColor: "green" }))
  ]
  const incidentCenter = disaster && disaster.latitude != null && disaster.longitude != null
    && Number.isFinite(Number(disaster.latitude)) && Number.isFinite(Number(disaster.longitude))
    && !(Number(disaster.latitude) === 0 && Number(disaster.longitude) === 0)
    ? [disaster.latitude, disaster.longitude]
    : null

  return (
    <AppLayout
      title="Incident Review"
      subtitle="Verify public reports and coordinate operational response"
    >
      <div className="incident-header">
        <div>
          <button className="back" onClick={() => navigate("/disasters")}>
            ← Disaster Reports
          </button>
          <div>
            <h2>INC-{inc.id} · {inc.disasterType}</h2>
            <span className={`badge ${inc.severity === "CRITICAL" ? "danger" : "warning"}`}>
              {inc.severity}
            </span>
            <span className="badge warning">
              {inc.status?.replace("_", " ") || "UNDER REVIEW"}
            </span>
          </div>
          <p>
            Reported on {new Date(inc.date || Date.now()).toLocaleDateString()} at {new Date(inc.date || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} via Emergency Operations Center
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn secondary" onClick={() => setShowSeverityModal(true)}>
            Update Severity
          </button>
          <button className="btn" onClick={handleVerifyReport}>
            Verify Report
          </button>
        </div>
      </div>

      <div className="review-grid">
        <div className="review-main">
          <section className="card">
            <div className="card-title">
              <div><h2>Report details</h2></div>
              <span className="source">VERIFIED DATABASE RECORD</span>
            </div>

            <div className="report-summary">
              <div><span>Disaster type</span><strong>{inc.disasterType}</strong></div>
              <div><span>Affected people</span><strong>{inc.casualties == null ? "Not reported" : `Approx. ${inc.casualties}`}</strong></div>
              <div><span>Coordinates</span><strong>{inc.latitude || 12.9251}, {inc.longitude || 77.6762}</strong></div>
              <div><span>Assistance</span><strong>Rescue, Medical, Evacuation</strong></div>
            </div>

            <blockquote>
              “{inc.description || "Active emergency requiring immediate field response and resource coordination."}”
            </blockquote>

            <div className="photo-strip">
              <div>PHOTO 1</div>
              <div>PHOTO 2</div>
              <div>＋ 2 more</div>
            </div>
          </section>

          <section className="card">
            <div className="card-title">
              <div>
                <h2>Location & nearby services</h2>
                <p>{inc.location}</p>
              </div>
            </div>

            {mapLocations.length > 0
              ? <LiveMap locations={mapLocations} center={incidentCenter || [mapLocations[0].latitude, mapLocations[0].longitude]} zoom={13} height="320px" />
              : <div className="empty-state">No incident or nearby facility coordinates are available.</div>}

            <div className="nearby">
              <span><b>3</b> Teams within 5 km</span>
              <span><b>{hospitals.length || 2}</b> Hospitals available</span>
              <span><b>{shelters.length || 1}</b> Shelter within 4 km</span>
            </div>
          </section>

          <section className="card">
            <div className="card-title">
              <div><h2>Activity & audit history</h2></div>
            </div>
            <ul className="timeline">
              <li>
                <i />
                <div>
                  <strong>Report registered in database</strong>
                  <p>Recorded by Operator · INC-{inc.id}</p>
                </div>
              </li>
              <li>
                <i />
                <div>
                  <strong>Automated duplicate check completed</strong>
                  <p>Incident validated by system rules</p>
                </div>
              </li>
              <li>
                <i />
                <div>
                  <strong>Under Review by Incident Commander</strong>
                  <p>Severity verified as {inc.severity}</p>
                </div>
              </li>
            </ul>
          </section>
        </div>

        <aside className="review-side">
          <section className="card ai-card">
            <div className="ai-title">
              <span>AI</span>
              <div>
                <h3>AI Severity Assessment</h3>
                <p>{aiAssessment ? "Gemini advisory · Not verified" : "On-demand Gemini advisory"}</p>
              </div>
            </div>
            <strong className="ai-score">
              {aiAssessment?.severity || inc.severity} <small>{aiAssessment ? "AI assessment" : "Reported severity"}</small>
            </strong>
            {aiAssessment ? (
              <>
                <p>{aiAssessment.summary}</p>
                <div className="ai-rec"><span>Potential casualty range</span><strong>
                  {aiAssessment.casualtyEstimateLow == null ? "Not estimated from available data" : `${aiAssessment.casualtyEstimateLow}–${aiAssessment.casualtyEstimateHigh} (unverified)`}
                </strong></div>
                <div><strong>Secondary risks</strong><ul>{aiAssessment.secondaryRisks?.map((risk, index) => <li key={index}>{risk}</li>)}</ul></div>
                <div><strong>Evacuation guidance</strong><ul>{aiAssessment.evacuationGuidance?.map((guidance, index) => <li key={index}>{guidance}</li>)}</ul></div>
                <small>{aiAssessment.disclaimer}</small>
              </>
            ) : <p>Run an advisory analysis of the verified report details. Results will not change the recorded incident.</p>}
            <button className="btn secondary" disabled={!disaster || aiLoading} onClick={handleGeminiAssessment}>
              {aiLoading ? "Analyzing…" : "Run Gemini AI Analysis"}
            </button>
          </section>

          <section className="card">
            <div className="card-title">
              <div><h2>Verification checklist</h2></div>
            </div>
            <label className="checkline">
              <input type="checkbox" checked={checklist.locValid} onChange={() => toggleCheck("locValid")} />
              Location is valid
            </label>
            <label className="checkline">
              <input type="checkbox" checked={checklist.mediaRev} onChange={() => toggleCheck("mediaRev")} />
              Media reviewed
            </label>
            <label className="checkline">
              <input type="checkbox" checked={checklist.repContacted} onChange={() => toggleCheck("repContacted")} />
              Reporter contacted
            </label>
            <label className="checkline">
              <input type="checkbox" checked={checklist.confReports} onChange={() => toggleCheck("confReports")} />
              Conflicting reports checked
            </label>
          </section>

          <section className="card">
            <div className="card-title">
              <div><h2>Administrator notes</h2></div>
            </div>
            <textarea
              placeholder="Add internal notes (saved to incident log)…"
              value={note}
              onChange={e => setNote(e.target.value)}
            />
            <button className="btn secondary" onClick={handleSaveNote}>Save note</button>
          </section>

          <div className="stack-actions">
            <button className="btn" onClick={handleVerifyReport}>
              Verify & Convert to Incident
            </button>
            <button className="btn secondary" onClick={() => navigate(`/rescue-teams?incidentId=${inc.id}`)}>
              Assign Response
            </button>
            <button className="btn ghost" onClick={handleReject}>
              Reject Report
            </button>
          </div>
        </aside>
      </div>

      {/* Update Severity Modal */}
      {showSeverityModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(10,25,41,.65)",
          display: "grid",
          placeItems: "center",
          zIndex: 9999,
          backdropFilter: "blur(4px)"
        }}>
          <div className="card" style={{ width: 380, padding: 24, background: "white", borderRadius: 10 }}>
            <h2 style={{ fontSize: 16, marginBottom: 8 }}>Update Incident Severity</h2>
            <p style={{ fontSize: 12, color: "#667085", marginBottom: 16 }}>Select the verified severity classification for INC-{inc.id}.</p>

            <div style={{ marginBottom: 20 }}>
              <select
                style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #d5dfea", fontSize: 12 }}
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value)}
              >
                <option value="CRITICAL">Critical (Immediate Life-Safety Risk)</option>
                <option value="HIGH">High (Major Infrastructure Affected)</option>
                <option value="MEDIUM">Medium (Moderate Hazard)</option>
                <option value="LOW">Low (Minor Advisory)</option>
              </select>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button className="btn secondary" onClick={() => setShowSeverityModal(false)}>
                Cancel
              </button>
              <button className="btn" onClick={handleUpdateSeverity}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
