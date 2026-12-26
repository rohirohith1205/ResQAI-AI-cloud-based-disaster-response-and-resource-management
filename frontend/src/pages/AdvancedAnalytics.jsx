import React, { useState, useEffect, useMemo } from 'react'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import ChartCard from '../components/ChartCard'
import SectionCard from '../components/SectionCard'
import { StatsSkeleton, ChartSkeleton } from '../components/LoadingSkeleton'
import { analyticsApi, disasterApi, hospitalOperationsApi, shelterOperationsApi, getStoredUserSafe } from '../services/api'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import {
  Box, Typography, LinearProgress, useTheme
} from '@mui/material'
import WavesIcon from '@mui/icons-material/Waves'
import LocalHospitalIcon from '@mui/icons-material/LocalHospital'
import HomeIcon from '@mui/icons-material/Home'
import PeopleIcon from '@mui/icons-material/People'
import InventoryIcon from '@mui/icons-material/Inventory'
import TimerIcon from '@mui/icons-material/Timer'
import HotelIcon from '@mui/icons-material/Hotel'
import HealingIcon from '@mui/icons-material/Healing'
import MedicalServicesIcon from '@mui/icons-material/MedicalServices'
import BloodtypeIcon from '@mui/icons-material/Bloodtype'
import NightShelterIcon from '@mui/icons-material/NightShelter'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import WaterDropIcon from '@mui/icons-material/WaterDrop'
import BoltIcon from '@mui/icons-material/Bolt'
import SpeedIcon from '@mui/icons-material/Speed'

const COLORS = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff8a65', '#ce93d8']

const utilColor = (p) => (p <= 60 ? '#2e7d32' : p <= 85 ? '#f9a825' : '#d32f2f')

const levelColor = (level) => {
  if (level === 'EXCELLENT') return '#2e7d32'
  if (level === 'GOOD') return '#0277bd'
  if (level === 'MODERATE') return '#f9a825'
  return '#d32f2f'
}

const supplyColor = (status) => {
  if (status === 'SUFFICIENT' || status === 'OK') return '#2e7d32'
  if (status === 'LOW') return '#f9a825'
  return '#d32f2f'
}

export default function AdvancedAnalytics() {
  const [analytics, setAnalytics] = useState(null)
  const [disasters, setDisasters] = useState([])
  const [hospitalData, setHospitalData] = useState(null)
  const [shelterData, setShelterData] = useState(null)
  const [loading, setLoading] = useState(true)

  const userRole = getStoredUserSafe().role
  const theme = useTheme()
  const gridColor = theme.palette.divider

  const tooltipStyle = {
    backgroundColor: theme.palette.background.paper,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 10,
    fontSize: '0.8rem',
  }
  const tickStyle = { fontSize: 11, fill: theme.palette.text.secondary }

  useEffect(() => {
    Promise.allSettled([
      analyticsApi.get(),
      userRole === 'ADMIN' ? disasterApi.getAll() : Promise.resolve({ data: { content: [] } }),
      hospitalOperationsApi.getDashboard(),
      shelterOperationsApi.getDashboard()
    ]).then(([analyticsRes, disastersRes, hospitalRes, shelterRes]) => {
      if (analyticsRes.status === 'fulfilled') setAnalytics(analyticsRes.value?.data || null)
      if (disastersRes.status === 'fulfilled') setDisasters(disastersRes.value?.data?.content || [])
      if (hospitalRes.status === 'fulfilled') setHospitalData(hospitalRes.value?.data || null)
      if (shelterRes.status === 'fulfilled') setShelterData(shelterRes.value?.data || null)
    }).finally(() => setLoading(false))
  }, [userRole])

  // Platform Disasters Data
  const monthlyData = analytics?.disastersByMonth ? Object.entries(analytics.disastersByMonth).map(([month, count]) => ({ month, count })) : []
  const typeData = analytics?.disastersByType ? Object.entries(analytics.disastersByType).map(([name, value]) => ({ name, value })) : []
  const severityData = analytics?.disastersBySeverity ? Object.entries(analytics.disastersBySeverity).map(([name, count]) => ({ name, count })) : []
  const statusData = analytics?.disastersByStatus ? Object.entries(analytics.disastersByStatus).map(([name, value]) => ({ name, value })) : []

  // Hospital Chart Data
  const bedChartData = useMemo(() => {
    if (!hospitalData?.hospitals) return []
    return hospitalData.hospitals.slice(0, 12).map(h => ({
      name: h.name.length > 15 ? h.name.slice(0, 13) + '..' : h.name,
      value: Math.round(h.bedUtilizationPercent || 0)
    }))
  }, [hospitalData])

  const icuChartData = useMemo(() => {
    if (!hospitalData?.hospitals) return []
    return hospitalData.hospitals.slice(0, 12).map(h => ({
      name: h.name.length > 15 ? h.name.slice(0, 13) + '..' : h.name,
      value: Math.round(h.icuOccupancyPercent || 0)
    }))
  }, [hospitalData])

  const hospitalCapacityChartData = useMemo(() => {
    if (!hospitalData?.hospitals) return []
    return hospitalData.hospitals.slice(0, 12).map(h => ({
      name: h.name.length > 15 ? h.name.slice(0, 13) + '..' : h.name,
      value: Math.round(h.emergencyCapacityScore || 0),
      level: h.emergencyCapacityLevel
    }))
  }, [hospitalData])

  const bloodChartData = useMemo(() => {
    if (!hospitalData?.hospitals) return []
    const totals = {}
    hospitalData.hospitals.forEach(h => {
      (h.bloodGroups || []).forEach(bg => {
        totals[bg.group] = (totals[bg.group] || 0) + (bg.units || 0)
      })
    })
    const order = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    return order.map(grp => {
      const units = totals[grp] || 0
      return {
        name: grp,
        units,
        fill: units < 50 ? '#d32f2f' : units < 100 ? '#f9a825' : '#2e7d32'
      }
    })
  }, [hospitalData])

  const doctorPie = useMemo(() => {
    if (!hospitalData?.doctorSummary) return []
    const ds = hospitalData.doctorSummary
    return [
      { name: 'Available', value: ds.availableDoctors || 0, fill: '#2e7d32' },
      { name: 'On Duty', value: ds.onDuty || 0, fill: '#0277bd' },
      { name: 'Off Duty', value: ds.offDuty || 0, fill: '#f9a825' }
    ].filter(item => item.value > 0)
  }, [hospitalData])

  const ambulancePie = useMemo(() => {
    if (!hospitalData?.ambulanceSummary) return []
    const as = hospitalData.ambulanceSummary
    return [
      { name: 'Available', value: as.available || 0, fill: '#2e7d32' },
      { name: 'On Emergency', value: as.onEmergency || 0, fill: '#ef6c00' },
      { name: 'Maintenance', value: as.underMaintenance || 0, fill: '#d32f2f' }
    ].filter(item => item.value > 0)
  }, [hospitalData])

  // Shelter Chart Data
  const shelterOccupancyChart = useMemo(() => {
    if (!shelterData?.shelters) return []
    return shelterData.shelters.slice(0, 12).map(s => ({
      name: s.name.length > 15 ? s.name.slice(0, 13) + '..' : s.name,
      value: Math.round(s.occupancyPercent || 0)
    }))
  }, [shelterData])

  const shelterCapacityPie = useMemo(() => {
    if (!shelterData?.shelters) return []
    const totalOccupancy = shelterData.shelters.reduce((acc, x) => acc + (x.occupancy || 0), 0)
    const totalAvailable = shelterData.shelters.reduce((acc, x) => acc + (x.availableSpace || 0), 0)
    return [
      { name: 'Occupied', value: totalOccupancy, fill: '#ef6c00' },
      { name: 'Available', value: totalAvailable, fill: '#2e7d32' }
    ].filter(item => item.value > 0)
  }, [shelterData])

  const shelterReadinessChart = useMemo(() => {
    if (!shelterData?.shelters) return []
    return shelterData.shelters.slice(0, 12).map(s => ({
      name: s.name.length > 15 ? s.name.slice(0, 13) + '..' : s.name,
      value: Math.round(s.readinessScore || 0),
      level: s.readinessLevel
    }))
  }, [shelterData])

  const shelterFoodChart = useMemo(() => {
    if (!shelterData?.shelters) return []
    return shelterData.shelters.slice(0, 12).map(s => ({
      name: s.name.length > 15 ? s.name.slice(0, 13) + '..' : s.name,
      value: Math.round((s.foodDaysRemaining || 0) * 10) / 10,
      status: s.foodStatus
    }))
  }, [shelterData])

  const shelterWaterChart = useMemo(() => {
    if (!shelterData?.shelters) return []
    return shelterData.shelters.slice(0, 12).map(s => ({
      name: s.name.length > 15 ? s.name.slice(0, 13) + '..' : s.name,
      value: Math.round((s.waterDaysRemaining || 0) * 10) / 10,
      status: s.waterStatus
    }))
  }, [shelterData])

  const shelterPowerPie = useMemo(() => {
    if (!shelterData?.shelters) return []
    const counts = (k) => shelterData.shelters.filter(s => s.powerStatus === k).length
    return [
      { name: 'Available', value: counts('AVAILABLE'), fill: '#2e7d32' },
      { name: 'Backup Mode', value: counts('BACKUP_MODE'), fill: '#f9a825' },
      { name: 'Power Failure', value: counts('POWER_FAILURE'), fill: '#d32f2f' }
    ].filter(item => item.value > 0)
  }, [shelterData])

  const shelterForecastChart = useMemo(() => {
    if (!shelterData?.shelters) return []
    return shelterData.shelters.slice(0, 12).map(s => ({
      name: s.name.length > 15 ? s.name.slice(0, 13) + '..' : s.name,
      arrivals: s.dailyArrivals || 0,
      departures: s.dailyDepartures || 0
    }))
  }, [shelterData])

  const metrics = [
    { label: 'Avg Response Time', value: `${(analytics?.averageResponseTimeHours || 0).toFixed(1)}h` },
    { label: 'Avg Resolution Time', value: `${(analytics?.averageResolutionTimeHours || 0).toFixed(1)}h` },
    { label: 'Resource Utilization', value: `${analytics?.resourceUtilizationPercent || 0}%` },
    { label: 'Volunteer Activity', value: `${analytics?.volunteerActivityPercent || 0}%` },
    { label: 'Hospital Occupancy', value: `${analytics?.hospitalOccupancyPercent || 0}%` },
    { label: 'Shelter Occupancy', value: `${analytics?.shelterOccupancyPercent || 0}%` },
  ]

  const utilizationMetrics = [
    { label: 'Resource Utilization', value: analytics?.resourceUtilizationPercent || 0, color: theme.palette.primary.main },
    { label: 'Volunteer Activity', value: analytics?.volunteerActivityPercent || 0, color: theme.palette.success.main },
    { label: 'Hospital Occupancy', value: analytics?.hospitalOccupancyPercent || 0, color: theme.palette.accent?.main || '#00b0ff' },
    { label: 'Shelter Occupancy', value: analytics?.shelterOccupancyPercent || 0, color: theme.palette.error.main },
  ]

  if (loading) return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box component="main" sx={{ flex: 1, p: { xs: 1.5, md: 2.25 }, backgroundColor: 'background.default', minHeight: '100vh' }}>
        <StatsSkeleton />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.5, mt: 1.5 }}>
          <ChartSkeleton /><ChartSkeleton /><ChartSkeleton /><ChartSkeleton />
        </Box>
      </Box>
    </Box>
  )

  const statCards = [
    { icon: <WavesIcon />, value: analytics?.totalDisasters || 0, label: 'Total Disasters', color: 'primary.main' },
    { icon: <LocalHospitalIcon />, value: analytics?.totalHospitals || (hospitalData?.hospitals?.length || 0), label: 'Hospitals', color: 'success.main' },
    { icon: <HomeIcon />, value: analytics?.totalShelters || (shelterData?.shelters?.length || 0), label: 'Shelters', color: 'accent.main' },
    { icon: <PeopleIcon />, value: analytics?.totalVolunteers || 0, label: 'Volunteers', color: 'warning.main' },
    { icon: <InventoryIcon />, value: analytics?.totalResources || 0, label: 'Resources', color: 'primary.main' },
    { icon: <TimerIcon />, value: analytics?.averageResponseTimeHours || 0, label: 'Avg Response', sublabel: `${(analytics?.averageResponseTimeHours || 0).toFixed(1)} hours`, color: 'warning.main' },
  ]

  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box component="main" sx={{ flex: 1, p: { xs: 1.5, md: 2.25 }, backgroundColor: 'background.default', minHeight: '100vh' }}>
        <PageHeader
          title="Advanced Analytics & Operations Intelligence"
          subtitle="Comprehensive analytics, incident trends, hospital capacity pressure, and shelter readiness"
        />

        {/* Platform Stat Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 1fr 1fr', lg: 'repeat(6, 1fr)' }, gap: 1.25, mb: 1.5 }}>
          {statCards.map((s, i) => (
            <StatCard key={i} icon={s.icon} value={s.value} label={s.label} sublabel={s.sublabel} color={s.color} />
          ))}
        </Box>

        {/* Disaster Incident Trends */}
        <SectionCard
          title="Incident Trends & Distribution"
          subtitle="Historical and real-time disaster reports analysis"
          icon={WavesIcon}
          sx={{ mb: 1.5, height: 'auto', alignSelf: 'start' }}
        >
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1 }}>
            {monthlyData.length > 0 && (
              <ChartCard title="Monthly Disasters" subtitle="Incident frequency over time">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyData} margin={{ top: 8, right: 14, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="month" tick={tickStyle} axisLine={false} tickLine={false} />
                    <YAxis tick={tickStyle} axisLine={false} tickLine={false} width={36} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: theme.palette.action.hover }} />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                    <Line type="monotone" dataKey="count" stroke={theme.palette.primary.main} strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>
            )}

            {typeData.length > 0 && (
              <ChartCard title="Disasters by Type" subtitle="Distribution across hazard categories">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={typeData} margin={{ top: 8, right: 14, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="name" tick={tickStyle} axisLine={false} tickLine={false} />
                    <YAxis tick={tickStyle} axisLine={false} tickLine={false} width={36} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: theme.palette.action.hover }} />
                    <Bar dataKey="value" fill={theme.palette.accent?.main || '#00b0ff'} radius={[4, 4, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            )}

            {severityData.length > 0 && (
              <ChartCard title="Severity Trends" subtitle="Breakdown by incident severity level">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={severityData} margin={{ top: 8, right: 14, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="name" tick={tickStyle} axisLine={false} tickLine={false} />
                    <YAxis tick={tickStyle} axisLine={false} tickLine={false} width={36} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: theme.palette.action.hover }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {severityData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            )}

            {statusData.length > 0 && (
              <ChartCard title="Status Distribution" subtitle="Active, in-progress, and resolved incidents" height={190}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="46%" outerRadius={62} label>
                      {statusData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>
            )}
          </Box>
        </SectionCard>

        {/* Hospital Operations Analytics Section */}
        <SectionCard
          title="Hospital Operations Analytics"
          subtitle="Hospital bed pressure, ICU occupancy, emergency readiness scores, and blood inventory"
          icon={LocalHospitalIcon}
          sx={{ mb: 1.5, height: 'auto', alignSelf: 'start' }}
        >
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1 }}>
            <ChartCard title="Hospital Bed Utilization" subtitle="Occupied / total capacity by facility (green ≤60% · amber ≤85% · red >85%)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bedChartData} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis unit="%" domain={[0, 100]} tick={tickStyle} axisLine={false} tickLine={false} width={38} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}%`} />
                  <Bar dataKey="value" name="Utilization" radius={[4, 4, 0, 0]}>
                    {bedChartData.map((e, i) => <Cell key={i} fill={utilColor(e.value)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="ICU Occupancy Pressure" subtitle="Critical care ICU pressure across key hospitals">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={icuChartData} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis unit="%" domain={[0, 100]} tick={tickStyle} axisLine={false} tickLine={false} width={38} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}%`} />
                  <Bar dataKey="value" name="ICU Occupancy" radius={[4, 4, 0, 0]}>
                    {icuChartData.map((e, i) => <Cell key={i} fill={utilColor(e.value)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Emergency Capacity Score" subtitle="Overall facility readiness score">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hospitalCapacityChartData} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis unit="%" domain={[0, 100]} tick={tickStyle} axisLine={false} tickLine={false} width={38} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}%`} />
                  <Bar dataKey="value" name="Readiness Score" radius={[4, 4, 0, 0]}>
                    {hospitalCapacityChartData.map((h, i) => <Cell key={i} fill={levelColor(h.level)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Blood Stock Inventory" subtitle="Units available by blood group (red = low stock)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bloodChartData} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
                  <YAxis tick={tickStyle} axisLine={false} tickLine={false} width={36} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v} units`} />
                  <Bar dataKey="units" name="Units" radius={[4, 4, 0, 0]}>
                    {bloodChartData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Doctor Availability" subtitle="Aggregate medical staffing across facilities" height={190}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={doctorPie} dataKey="value" nameKey="name" cx="50%" cy="46%" outerRadius={62} label>
                    {doctorPie.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Ambulance Fleet Status" subtitle="Emergency response fleet composition" height={190}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={ambulancePie} dataKey="value" nameKey="name" cx="50%" cy="46%" outerRadius={62} label>
                    {ambulancePie.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </Box>
        </SectionCard>

        {/* Shelter Operations Analytics Section */}
        <SectionCard
          title="Shelter Operations Analytics"
          subtitle="Shelter occupancy distribution, supply reserves, utility posture, and inflow forecasts"
          icon={NightShelterIcon}
          sx={{ mb: 1.5, height: 'auto', alignSelf: 'start' }}
        >
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1 }}>
            <ChartCard title="Shelter Occupancy Distribution" subtitle="Live occupancy % by facility (green ≤60% · amber ≤85% · red >85%)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shelterOccupancyChart} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis unit="%" domain={[0, 100]} tick={tickStyle} axisLine={false} tickLine={false} width={38} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}%`} />
                  <Bar dataKey="value" name="Occupancy %" radius={[4, 4, 0, 0]}>
                    {shelterOccupancyChart.map((e, i) => <Cell key={i} fill={utilColor(e.value)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Total Capacity Utilization" subtitle="Aggregate occupied vs available shelter space" height={190}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={shelterCapacityPie} dataKey="value" nameKey="name" cx="50%" cy="46%" outerRadius={62} label>
                    {shelterCapacityPie.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Shelter Readiness Score" subtitle="Composite readiness score by shelter facility">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shelterReadinessChart} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis unit="%" domain={[0, 100]} tick={tickStyle} axisLine={false} tickLine={false} width={38} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}%`} />
                  <Bar dataKey="value" name="Readiness" radius={[4, 4, 0, 0]}>
                    {shelterReadinessChart.map((e, i) => <Cell key={i} fill={levelColor(e.level)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Power & Utility Posture" subtitle="Electrical grid and backup generator readiness" height={190}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={shelterPowerPie} dataKey="value" nameKey="name" cx="50%" cy="46%" outerRadius={62} label>
                    {shelterPowerPie.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Food Stock Reserves" subtitle="Estimated days of food remaining by shelter">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shelterFoodChart} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis unit="d" tick={tickStyle} axisLine={false} tickLine={false} width={36} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v} days`} />
                  <Bar dataKey="value" name="Days remaining" radius={[4, 4, 0, 0]}>
                    {shelterFoodChart.map((e, i) => <Cell key={i} fill={supplyColor(e.status)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Water Supply Reserves" subtitle="Estimated days of potable water remaining by shelter">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shelterWaterChart} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis unit="d" tick={tickStyle} axisLine={false} tickLine={false} width={36} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v} days`} />
                  <Bar dataKey="value" name="Days remaining" radius={[4, 4, 0, 0]}>
                    {shelterWaterChart.map((e, i) => <Cell key={i} fill={supplyColor(e.status)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Shelter Inflow Forecast"
              subtitle="Projected daily arrivals vs departures by facility"
              sx={{ gridColumn: { xs: 'span 1', md: 'span 2' } }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={shelterForecastChart} margin={{ top: 8, right: 10, left: -14, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: theme.palette.text.secondary }} interval={0} angle={-25} textAnchor="end" height={44} axisLine={false} tickLine={false} />
                  <YAxis tick={tickStyle} axisLine={false} tickLine={false} width={36} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                  <Bar dataKey="arrivals" name="Daily arrivals" fill="#2e7d32" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="departures" name="Daily departures" fill="#ef6c00" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </Box>
        </SectionCard>

        {/* Performance Metrics & Rates */}
        <SectionCard title="Performance & Utilization Overview" icon={SpeedIcon} sx={{ mb: 1.5, height: 'auto', alignSelf: 'start' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 1fr 1fr', md: 'repeat(6, 1fr)' }, gap: 1.25 }}>
            {metrics.map((m, i) => (
              <Box key={i} sx={{ p: 1.25, bgcolor: theme.palette.action.hover, borderRadius: 1.5 }}>
                <Typography variant="caption" color="text.secondary" display="block">{m.label}</Typography>
                <Typography variant="h5" fontWeight={700} sx={{ fontSize: '1.25rem' }}>{m.value}</Typography>
              </Box>
            ))}
          </Box>

          <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 2, mb: 1.25 }}>Utilization Rates</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.25 }}>
            {utilizationMetrics.map((um, i) => (
              <Box key={i} sx={{ mb: 0.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2">{um.label}</Typography>
                  <Typography variant="body2" fontWeight={700}>{um.value}%</Typography>
                </Box>
                <LinearProgress variant="determinate" value={um.value} sx={{
                  height: 8, borderRadius: 4,
                  backgroundColor: theme.palette.action.hover,
                  '& .MuiLinearProgress-bar': { backgroundColor: um.color, borderRadius: 4 }
                }} />
              </Box>
            ))}
          </Box>
        </SectionCard>

        <Footer />
      </Box>
    </Box>
  )
}
