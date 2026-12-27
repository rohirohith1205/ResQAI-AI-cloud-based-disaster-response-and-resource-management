import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Alert, Box, Button, Chip, Divider, Grid, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import EditIcon from '@mui/icons-material/Edit'
import SaveIcon from '@mui/icons-material/Save'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import UploadFileIcon from '@mui/icons-material/UploadFile'

import Sidebar from '../components/Sidebar'
import PageHeader from '../components/PageHeader'
import Footer from '../components/Footer'
import { TableSkeleton } from '../components/LoadingSkeleton'
import { caseStudyApi, getStoredUserSafe } from '../services/api'
import toast from 'react-hot-toast'

const fmt = (v) => v ? new Date(v).toLocaleString() : 'Unavailable'
const val = (v) => (v && String(v).trim()) ? v : 'Unavailable'

export default function DisasterCaseStudyDetail() {
  const { disasterId } = useParams()
  const navigate = useNavigate()
  const user = getStoredUserSafe()
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'DMO'

  const [study, setStudy] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)

  const [form, setForm] = useState({
    title: '',
    description: '',
    imageUrl: '',
    responseStrategy: '',
    challengesFaced: '',
    solutionsImplemented: '',
    recommendations: '',
    lessonsLearned: ''
  })

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await caseStudyApi.getResolvedDetail(disasterId)
      const d = res.data
      setStudy(d)
      setForm({
        title: d.title || '',
        description: d.description || '',
        imageUrl: d.imageUrl || '',
        responseStrategy: d.responseStrategy || '',
        challengesFaced: d.challengesFaced || '',
        solutionsImplemented: d.solutionsImplemented || '',
        recommendations: d.recommendations || '',
        lessonsLearned: d.lessonsLearned || ''
      })
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load disaster case study')
    } finally {
      setLoading(false)
    }
  }, [disasterId])

  useEffect(() => { loadDetail() }, [loadDetail])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await caseStudyApi.updateResolved(disasterId, form)
      setStudy(res.data)
      setEditing(false)
      toast.success('Case study updated')
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to save case study')
    } finally {
      setSaving(false)
    }
  }

  const handleTogglePublish = async () => {
    if (!study) return
    try {
      const res = await caseStudyApi.setResolvedPublished(disasterId, !study.published)
      setStudy(res.data)
      toast.success(res.data.published ? 'Case study published' : 'Case study unpublished')
    } catch (err) {
      toast.error(err?.response?.data?.error || 'Failed to update publish status')
    }
  }

  const handleExportPdf = async () => {
    setExporting(true)
    try {
      const res = await caseStudyApi.exportResolvedPdf(disasterId)
      const blob = new Blob([res.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `disaster-case-study-${disasterId}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to export PDF')
    } finally {
      setExporting(false)
    }
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please select an image smaller than 2 MB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setForm(f => ({ ...f, imageUrl: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Sidebar />
      <Box component="main" sx={{ flexGrow: 1, p: 3, display: 'flex', flexDirection: 'column' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 2 }} spacing={1}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/case-studies')}>
            Back to Disaster Case Studies
          </Button>
          {study && (
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Button variant="outlined" startIcon={<PictureAsPdfIcon />} onClick={handleExportPdf} disabled={exporting}>
                Export PDF
              </Button>
              {isAdmin && (
                <>
                  <Button
                    variant="outlined"
                    color={study.published ? 'warning' : 'success'}
                    startIcon={study.published ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    onClick={handleTogglePublish}
                  >
                    {study.published ? 'Unpublish' : 'Publish'}
                  </Button>
                  {!editing ? (
                    <Button variant="contained" startIcon={<EditIcon />} onClick={() => setEditing(true)}>
                      Edit Case Study
                    </Button>
                  ) : (
                    <>
                      <Button variant="outlined" onClick={() => setEditing(false)}>Cancel</Button>
                      <Button variant="contained" color="success" startIcon={<SaveIcon />} onClick={handleSave} disabled={saving}>
                        Save Changes
                      </Button>
                    </>
                  )}
                </>
              )}
            </Stack>
          )}
        </Stack>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {loading ? (
          <TableSkeleton rows={8} />
        ) : study && (
          <Stack spacing={3} sx={{ flex: 1 }}>
            <PageHeader
              title={study.title}
              subtitle={`${val(study.disasterType)} • ${val(study.location)} • Resolved`}
            />

            {/* A. Disaster Overview */}
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>A. Disaster Overview</Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2.5}>
                <Grid item xs={12} md={study.imageUrl || editing ? 8 : 12}>
                  <Stack spacing={1.25}>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                      <Chip label={val(study.disasterType)} color="primary" size="small" />
                      <Chip label={`Severity: ${val(study.severity)}`} color="warning" size="small" />
                      <Chip label="Status: Resolved" color="success" size="small" />
                      <Chip label={study.published ? 'Published' : 'Unpublished'} variant="outlined" size="small" />
                    </Stack>
                    {editing ? (
                      <>
                        <TextField label="Case Study Title" size="small" fullWidth value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                        <TextField label="Description of the Incident" size="small" fullWidth multiline rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                      </>
                    ) : (
                      <>
                        <Typography variant="body2"><b>Location:</b> {val(study.location)}</Typography>
                        <Typography variant="body2"><b>Date:</b> {fmt(study.date)}</Typography>
                        <Typography variant="body2"><b>Description:</b> {val(study.description)}</Typography>
                      </>
                    )}
                  </Stack>
                </Grid>
                {(study.imageUrl || editing) && (
                  <Grid item xs={12} md={4}>
                    {form.imageUrl && (
                      <Box component="img" src={form.imageUrl} alt={study.title} sx={{ width: '100%', maxHeight: 210, objectFit: 'cover', borderRadius: 1.5, mb: 1 }} />
                    )}
                    {editing && (
                      <Stack spacing={1}>
                        <TextField label="Disaster Image URL" size="small" fullWidth value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} />
                        <Button component="label" variant="outlined" size="small" startIcon={<UploadFileIcon />}>
                          Upload Image
                          <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                        </Button>
                      </Stack>
                    )}
                  </Grid>
                )}
              </Grid>
            </Paper>

            {/* B. Response Timeline */}
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>B. Response Timeline</Typography>
              <Divider sx={{ mb: 2 }} />
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell><b>Milestone</b></TableCell>
                      <TableCell><b>Recorded Timestamp</b></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <TableRow><TableCell>Report received</TableCell><TableCell>{fmt(study.reportReceivedAt)}</TableCell></TableRow>
                    <TableRow><TableCell>Rescue teams assigned</TableCell><TableCell>{fmt(study.rescueTeamsAssignedAt)}</TableCell></TableRow>
                    <TableRow><TableCell>Rescue operation started</TableCell><TableCell>{fmt(study.rescueOperationStartedAt)}</TableCell></TableRow>
                    <TableRow><TableCell>Arrival at hospital or shelter</TableCell><TableCell>{fmt(study.arrivalAtDestinationAt)}</TableCell></TableRow>
                    <TableRow><TableCell>Incident resolved</TableCell><TableCell>{fmt(study.incidentResolvedAt)}</TableCell></TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            {/* C. Rescue Operations */}
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>C. Rescue Operations</Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">TEAMS DEPLOYED</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {study.teamsDeployed?.length ? study.teamsDeployed.join(', ') : 'Unavailable'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">OPERATIONS COMPLETED</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {study.operationsTotal > 0 ? `${study.operationsCompleted} / ${study.operationsTotal}` : 'Unavailable'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">HOSPITALS INVOLVED</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {study.hospitalsInvolved?.length ? study.hospitalsInvolved.join(', ') : 'Unavailable'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="caption" color="text.secondary">SHELTERS INVOLVED</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {study.sheltersInvolved?.length ? study.sheltersInvolved.join(', ') : 'Unavailable'}
                  </Typography>
                </Grid>
              </Grid>
              {study.operations?.length > 0 && (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Operation</b></TableCell>
                        <TableCell><b>Team</b></TableCell>
                        <TableCell><b>Destination</b></TableCell>
                        <TableCell><b>Status</b></TableCell>
                        <TableCell><b>Completed At</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {study.operations.map((op, i) => (
                        <TableRow key={i}>
                          <TableCell>{op.missionCode}</TableCell>
                          <TableCell>{op.teamName}</TableCell>
                          <TableCell>{op.destination}</TableCell>
                          <TableCell>{op.status}</TableCell>
                          <TableCell>{fmt(op.completedAt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>

            {/* D. Resource Utilization */}
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>D. Resource Utilization</Typography>
              <Divider sx={{ mb: 2 }} />
              {(!study.resourcesRequested?.length && !study.resourcesApprovedAndDistributed?.length) ? (
                <Typography variant="body2" color="text.secondary">
                  Resource request and distribution records are unavailable for this incident.
                </Typography>
              ) : (
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                      Resources Requested (Total Qty: {study.totalQuantityRequested})
                    </Typography>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell><b>Resource</b></TableCell>
                            <TableCell><b>Qty</b></TableCell>
                            <TableCell><b>Status</b></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {study.resourcesRequested.map((r, i) => (
                            <TableRow key={i}>
                              <TableCell>{r.resourceName}</TableCell>
                              <TableCell>{r.quantity} {r.unit}</TableCell>
                              <TableCell>{r.status}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                      Resources Approved & Distributed (Total Qty: {study.totalQuantityDistributed})
                    </Typography>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell><b>Resource</b></TableCell>
                            <TableCell><b>Qty</b></TableCell>
                            <TableCell><b>Source</b></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {study.resourcesApprovedAndDistributed.length === 0 ? (
                            <TableRow><TableCell colSpan={3}>Unavailable</TableCell></TableRow>
                          ) : study.resourcesApprovedAndDistributed.map((r, i) => (
                            <TableRow key={i}>
                              <TableCell>{r.resourceName}</TableCell>
                              <TableCell>{r.quantity} {r.unit}</TableCell>
                              <TableCell>{r.source}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Grid>
                </Grid>
              )}
            </Paper>

            {/* E. Admin Insights (Optional Section) */}
            <Paper variant="outlined" sx={{ p: 2.5 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>E. Admin Insights (Optional)</Typography>
              <Divider sx={{ mb: 2 }} />
              {editing ? (
                <Stack spacing={2}>
                  <TextField label="Response Strategy" fullWidth multiline rows={2} value={form.responseStrategy} onChange={e => setForm(f => ({ ...f, responseStrategy: e.target.value }))} placeholder="Explain how the disaster was handled and what actions were taken." />
                  <TextField label="Challenges Faced" fullWidth multiline rows={2} value={form.challengesFaced} onChange={e => setForm(f => ({ ...f, challengesFaced: e.target.value }))} placeholder="Describe difficulties encountered during rescue and response operations." />
                  <TextField label="Solutions Implemented" fullWidth multiline rows={2} value={form.solutionsImplemented} onChange={e => setForm(f => ({ ...f, solutionsImplemented: e.target.value }))} placeholder="Explain how the challenges were overcome." />
                  <TextField label="Recommendations" fullWidth multiline rows={2} value={form.recommendations} onChange={e => setForm(f => ({ ...f, recommendations: e.target.value }))} placeholder="Suggest how similar disasters can be handled more effectively in the future." />
                  <TextField label="Lessons Learned" fullWidth multiline rows={2} value={form.lessonsLearned} onChange={e => setForm(f => ({ ...f, lessonsLearned: e.target.value }))} placeholder="Record important takeaways for future disaster-response teams." />
                </Stack>
              ) : (
                <Stack spacing={1.5}>
                  <Box><Typography variant="subtitle2" fontWeight={700}>Response Strategy</Typography><Typography variant="body2" color="text.secondary">{val(study.responseStrategy)}</Typography></Box>
                  <Box><Typography variant="subtitle2" fontWeight={700}>Challenges Faced</Typography><Typography variant="body2" color="text.secondary">{val(study.challengesFaced)}</Typography></Box>
                  <Box><Typography variant="subtitle2" fontWeight={700}>Solutions Implemented</Typography><Typography variant="body2" color="text.secondary">{val(study.solutionsImplemented)}</Typography></Box>
                  <Box><Typography variant="subtitle2" fontWeight={700}>Recommendations</Typography><Typography variant="body2" color="text.secondary">{val(study.recommendations)}</Typography></Box>
                  <Box><Typography variant="subtitle2" fontWeight={700}>Lessons Learned</Typography><Typography variant="body2" color="text.secondary">{val(study.lessonsLearned)}</Typography></Box>
                </Stack>
              )}
            </Paper>
          </Stack>
        )}

        <Footer />
      </Box>
    </Box>
  )
}
