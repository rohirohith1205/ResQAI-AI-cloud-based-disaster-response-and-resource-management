import React, { useState, useEffect, useMemo, useRef } from 'react'
import Sidebar from '../components/Sidebar'
import MapView from '../components/MapView'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import SectionCard from '../components/SectionCard'
import { StatsSkeleton, TableSkeleton } from '../components/LoadingSkeleton'
import EmptyState from '../components/EmptyState'
import { warehouseApi } from '../services/api'
import toast from 'react-hot-toast'
import {
  Box, Typography, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, IconButton, Paper, Tabs, Tab, Tooltip, TablePagination, Stack,
  Divider, LinearProgress
} from '@mui/material'
import InventoryIcon from '@mui/icons-material/Inventory'
import StoreIcon from '@mui/icons-material/Store'
import CategoryIcon from '@mui/icons-material/Category'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import VisibilityIcon from '@mui/icons-material/Visibility'
import SearchIcon from '@mui/icons-material/Search'
import ClearIcon from '@mui/icons-material/Clear'
import LayersIcon from '@mui/icons-material/Layers'
import WarehouseIcon from '@mui/icons-material/Warehouse'

export default function ResourceManagement() {
  const [tab, setTab] = useState(0) // 0: Resource Inventory, 1: Warehouse Management

  // Tab A: Resource Inventory state
  const [inventoryList, setInventoryList] = useState([])
  const [inventoryStats, setInventoryStats] = useState({
    totalResourceTypes: 0,
    totalWarehouses: 0,
    lowStockCount: 0,
    resourceSummaries: []
  })
  const [catalogList, setCatalogList] = useState([])
  const [invLoading, setInvLoading] = useState(true)
  const [invListLoading, setInvListLoading] = useState(false)

  // Tab A filters
  const [invSearch, setInvSearch] = useState('')
  const [invResourceFilter, setInvResourceFilter] = useState('ALL')
  const [invStateFilter, setInvStateFilter] = useState('ALL')
  const [invCityFilter, setInvCityFilter] = useState('ALL')
  const [invWarehouseFilter, setInvWarehouseFilter] = useState('ALL')
  const [invPage, setInvPage] = useState(0)
  const [invRowsPerPage, setInvRowsPerPage] = useState(10)

  // Tab B: Warehouse Management state
  const [warehouses, setWarehouses] = useState([])
  const [whStats, setWhStats] = useState({
    totalWarehouses: 0,
    activeWarehouses: 0,
    lowStockWarehouses: 0
  })
  const [whLoading, setWhLoading] = useState(true)
  const [whListLoading, setWhListLoading] = useState(false)

  // Tab B filters
  const [whSearch, setWhSearch] = useState('')
  const [whStateFilter, setWhStateFilter] = useState('ALL')
  const [whCityFilter, setWhCityFilter] = useState('ALL')
  const [whStatusFilter, setWhStatusFilter] = useState('ALL')
  const [whPage, setWhPage] = useState(0)
  const [whRowsPerPage, setWhRowsPerPage] = useState(10)

  // Shared geographic lists
  const [statesList, setStatesList] = useState([])
  const [citiesList, setCitiesList] = useState([])

  // Tab B Drilldown Modal & Map state
  const [selectedWarehouse, setSelectedWarehouse] = useState(null)
  const [warehouseStockRecords, setWarehouseStockRecords] = useState([])
  const [stockModalLoading, setStockModalLoading] = useState(false)
  const [warehouseModalOpen, setWarehouseModalOpen] = useState(false)
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629])
  const [mapZoom, setMapZoom] = useState(5)
  const isMountedRef = useRef(false)

  useEffect(() => {
    loadSharedMetadata()
    loadInventoryStats()
    loadInventoryData()
  }, [])

  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true
      return
    }
    if (tab === 0) {
      loadInventoryStats()
      loadInventoryData()
    } else {
      loadWarehouseStats()
      loadWarehouseData()
    }
  }, [tab])

  useEffect(() => {
    if (isMountedRef.current && tab === 0) {
      loadInventoryData()
    }
  }, [invResourceFilter, invStateFilter, invCityFilter, invWarehouseFilter])

  useEffect(() => {
    if (isMountedRef.current && tab === 1) {
      loadWarehouseData()
    }
  }, [whStateFilter, whCityFilter, whStatusFilter])

  const loadSharedMetadata = async () => {
    try {
      const [statesRes, citiesRes, catRes, whListRes] = await Promise.allSettled([
        warehouseApi.getStates(),
        warehouseApi.getCities(),
        warehouseApi.getCatalog(),
        warehouseApi.getAll({})
      ])

      if (statesRes.status === 'fulfilled' && Array.isArray(statesRes.value?.data)) {
        setStatesList(statesRes.value.data)
      }
      if (citiesRes.status === 'fulfilled' && Array.isArray(citiesRes.value?.data)) {
        setCitiesList(citiesRes.value.data)
      }
      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value?.data)) {
        setCatalogList(catRes.value.data)
      }
      if (whListRes.status === 'fulfilled' && Array.isArray(whListRes.value?.data)) {
        setWarehouses(whListRes.value.data)
      }
    } catch {
      toast.error('Failed to load metadata')
    }
  }

  // --- TAB A: RESOURCE INVENTORY ---
  const loadInventoryStats = async () => {
    try {
      const res = await warehouseApi.getInventoryStats()
      if (res?.data) {
        setInventoryStats(res.data)
      }
    } catch {
      toast.error('Failed to load inventory stats')
    } finally {
      setInvLoading(false)
    }
  }

  const loadInventoryData = async () => {
    setInvListLoading(true)
    try {
      const params = {}
      if (invSearch.trim()) params.search = invSearch.trim()
      if (invResourceFilter !== 'ALL') params.resourceId = invResourceFilter
      if (invStateFilter !== 'ALL') params.state = invStateFilter
      if (invCityFilter !== 'ALL') params.city = invCityFilter
      if (invWarehouseFilter !== 'ALL') params.warehouseId = invWarehouseFilter

      const res = await warehouseApi.getInventory(params)
      setInventoryList(Array.isArray(res.data) ? res.data : [])
      setInvPage(0)
    } catch {
      toast.error('Failed to load inventory stock records')
    } finally {
      setInvListLoading(false)
    }
  }

  const handleInvSearchSubmit = (e) => {
    e.preventDefault()
    loadInventoryData()
  }

  const handleInvReset = () => {
    setInvSearch('')
    setInvResourceFilter('ALL')
    setInvStateFilter('ALL')
    setInvCityFilter('ALL')
    setInvWarehouseFilter('ALL')
    setTimeout(() => {
      warehouseApi.getInventory({}).then(res => setInventoryList(res.data || []))
    }, 50)
  }

  // --- TAB B: WAREHOUSE MANAGEMENT ---
  const loadWarehouseStats = async () => {
    try {
      const res = await warehouseApi.getStats()
      if (res?.data) {
        setWhStats(res.data)
      }
    } catch {
      toast.error('Failed to load warehouse stats')
    } finally {
      setWhLoading(false)
    }
  }

  const loadWarehouseData = async () => {
    setWhListLoading(true)
    try {
      const params = {}
      if (whSearch.trim()) params.search = whSearch.trim()
      if (whStateFilter !== 'ALL') params.state = whStateFilter
      if (whCityFilter !== 'ALL') params.city = whCityFilter
      if (whStatusFilter !== 'ALL') params.status = whStatusFilter

      const res = await warehouseApi.getAll(params)
      setWarehouses(Array.isArray(res.data) ? res.data : [])
      setWhPage(0)
    } catch {
      toast.error('Failed to load warehouses')
    } finally {
      setWhListLoading(false)
    }
  }

  const handleWhSearchSubmit = (e) => {
    e.preventDefault()
    loadWarehouseData()
  }

  const handleWhReset = () => {
    setWhSearch('')
    setWhStateFilter('ALL')
    setWhCityFilter('ALL')
    setWhStatusFilter('ALL')
    setTimeout(() => {
      warehouseApi.getAll({}).then(res => setWarehouses(res.data || []))
    }, 50)
  }

  const handleWarehouseClick = async (wh) => {
    setSelectedWarehouse(wh)
    setWarehouseModalOpen(true)
    setStockModalLoading(true)
    try {
      const res = await warehouseApi.getStock(wh.id)
      setWarehouseStockRecords(Array.isArray(res.data) ? res.data : [])
    } catch {
      toast.error('Failed to load warehouse stock')
      setWarehouseStockRecords([])
    } finally {
      setStockModalLoading(false)
    }
  }

  const handleLocateWarehouse = (wh) => {
    if (wh.latitude && wh.longitude) {
      setMapCenter([wh.latitude, wh.longitude])
      setMapZoom(13)
      setSelectedWarehouse(wh)
      window.scrollTo({ top: 120, behavior: 'smooth' })
      toast.success(`Located ${wh.name} on map`)
    } else {
      toast.error('Coordinates not available for this warehouse')
    }
  }

  // Warehouse Map Markers
  const warehouseLocations = useMemo(() => {
    return warehouses.map(w => ({
      entityType: 'WAREHOUSE',
      entityId: w.id,
      name: w.name,
      latitude: w.latitude,
      longitude: w.longitude,
      status: `${w.city}, ${w.state} • ${w.status}`,
      markerColor: w.status === 'ACTIVE' ? 'blue' : 'gray'
    }))
  }, [warehouses])

  // Total available units summary across catalogue
  const totalAvailableUnitsFormatted = useMemo(() => {
    if (!inventoryStats.resourceSummaries || inventoryStats.resourceSummaries.length === 0) {
      return '0 Units'
    }
    const totalAvail = inventoryStats.resourceSummaries.reduce((sum, r) => sum + (r.availableQuantity || 0), 0)
    return totalAvail.toLocaleString()
  }, [inventoryStats.resourceSummaries])

  const paginatedInventory = inventoryList.slice(invPage * invRowsPerPage, invPage * invRowsPerPage + invRowsPerPage)
  const paginatedWarehouses = warehouses.slice(whPage * whRowsPerPage, whPage * whRowsPerPage + whRowsPerPage)

  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 3 }, backgroundColor: 'background.default', minHeight: '100vh' }}>
        <PageHeader
          title="Resource & Warehouse Management"
          subtitle="Track relief supplies, catalog inventories, regional warehouses, and emergency logistics"
        />

        {/* Tab Selector */}
        <Paper sx={{ borderRadius: 2, mb: 3, overflow: 'hidden' }}>
          <Tabs
            value={tab}
            onChange={(_, val) => setTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' } }}
          >
            <Tab icon={<InventoryIcon />} iconPosition="start" label="Resource Inventory" />
            <Tab icon={<StoreIcon />} iconPosition="start" label="Warehouse Management" />
          </Tabs>
        </Paper>

        {/* ================= TAB A: RESOURCE INVENTORY ================= */}
        {tab === 0 && (
          <>
            {invLoading ? (
              <StatsSkeleton />
            ) : (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
                <StatCard
                  icon={<CategoryIcon />}
                  value={inventoryStats.totalResourceTypes}
                  label="Total Resource Types"
                  color="primary.main"
                />
                <StatCard
                  icon={<InventoryIcon />}
                  value={totalAvailableUnitsFormatted}
                  label="Total Available Units"
                  color="success.main"
                />
                <StatCard
                  icon={<WarningAmberIcon />}
                  value={inventoryStats.lowStockCount}
                  label="Low-Stock Resource Items"
                  color="warning.main"
                />
                <StatCard
                  icon={<WarehouseIcon />}
                  value={inventoryStats.totalWarehouses}
                  label="Total Warehouses"
                  color="info.main"
                />
              </Box>
            )}

            {/* Catalog Breakdown Overview */}
            {inventoryStats.resourceSummaries && inventoryStats.resourceSummaries.length > 0 && (
              <SectionCard
                title="Resource Catalogue Stock Breakdown"
                subtitle="Calculated non-overlapping totals across all regional warehouses (Available = Total - Reserved - Assigned)"
                sx={{ mb: 3,height: 'auto', alignSelf: 'start' }}
              >
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
                  {inventoryStats.resourceSummaries.map((cat) => {
                    const avail = cat.totalQuantity - cat.reservedQuantity - cat.assignedQuantity
                    const percentAvail = cat.totalQuantity > 0 ? Math.round((avail / cat.totalQuantity) * 100) : 0
                    const isLow = cat.lowStockCount > 0

                    return (
                      <Paper key={cat.resourceId} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: isLow ? 'warning.light' : 'divider' }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={700}>{cat.resourceName}</Typography>
                            <Typography variant="caption" color="text.secondary">{cat.category} • Unit: {cat.unit}</Typography>
                          </Box>
                          <Chip
                            label={`${percentAvail}% Available`}
                            size="small"
                            color={percentAvail < 20 ? 'warning' : 'success'}
                            variant="outlined"
                          />
                        </Stack>
                        <Typography variant="h6" fontWeight={700} color="success.main">
                          {avail.toLocaleString()} <Typography component="span" variant="caption" color="text.secondary">{cat.unit} available</Typography>
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Total: {cat.totalQuantity.toLocaleString()} | Reserved: {cat.reservedQuantity.toLocaleString()} | Assigned: {cat.assignedQuantity.toLocaleString()}
                        </Typography>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(100, Math.max(0, percentAvail))}
                          color={percentAvail < 20 ? 'warning' : 'primary'}
                          sx={{ mt: 1, height: 6, borderRadius: 3 }}
                        />
                      </Paper>
                    )
                  })}
                </Box>
              </SectionCard>
            )}

            {/* Inventory Table & Filters */}
            <SectionCard
              title="Warehouse Stock Records"
              subtitle={`${inventoryList.length} stock line items found in database`}
              sx={{ height: 'auto' }}
            >
              {/* Filter Bar */}
              <Paper sx={{ p: 2, mb: 3, borderRadius: 2, backgroundColor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                <Box component="form" onSubmit={handleInvSearchSubmit} sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
                  <TextField
                    size="small"
                    label="Search Resource or Warehouse"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    sx={{ flex: { xs: '1 1 100%', sm: '1 1 220px' } }}
                  />

                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <InputLabel>Resource Type</InputLabel>
                    <Select
                      value={invResourceFilter}
                      label="Resource Type"
                      onChange={(e) => setInvResourceFilter(e.target.value)}
                    >
                      <MenuItem value="ALL">All Resource Types</MenuItem>
                      {catalogList.map(c => (
                        <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 150 }}>
                    <InputLabel>State</InputLabel>
                    <Select
                      value={invStateFilter}
                      label="State"
                      onChange={(e) => setInvStateFilter(e.target.value)}
                    >
                      <MenuItem value="ALL">All States</MenuItem>
                      {statesList.map(st => (
                        <MenuItem key={st} value={st}>{st}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 150 }}>
                    <InputLabel>City</InputLabel>
                    <Select
                      value={invCityFilter}
                      label="City"
                      onChange={(e) => setInvCityFilter(e.target.value)}
                    >
                      <MenuItem value="ALL">All Cities</MenuItem>
                      {citiesList.map(c => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 180 }}>
                    <InputLabel>Warehouse</InputLabel>
                    <Select
                      value={invWarehouseFilter}
                      label="Warehouse"
                      onChange={(e) => setInvWarehouseFilter(e.target.value)}
                    >
                      <MenuItem value="ALL">All Warehouses</MenuItem>
                      {warehouses.map(w => (
                        <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <Button
                    variant="contained"
                    type="submit"
                    startIcon={<SearchIcon />}
                    disabled={invListLoading}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    Filter
                  </Button>

                  <Button
                    variant="outlined"
                    color="inherit"
                    startIcon={<ClearIcon />}
                    onClick={handleInvReset}
                    sx={{ textTransform: 'none' }}
                  >
                    Reset
                  </Button>
                </Box>
              </Paper>

              {invListLoading ? (
                <TableSkeleton />
              ) : inventoryList.length === 0 ? (
                <EmptyState
                  title="No resource stock records found"
                  message="No inventory records matched your filters, or database contains no stock records."
                />
              ) : (
                <>
                  <TableContainer sx={{ mx: -1.5, width: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Resource Name</TableCell>
                          <TableCell>Category</TableCell>
                          <TableCell>Unit</TableCell>
                          <TableCell>Warehouse & Location</TableCell>
                          <TableCell align="right">Total Quantity</TableCell>
                          <TableCell align="right">Reserved</TableCell>
                          <TableCell align="right">Assigned</TableCell>
                          <TableCell align="right">Available Quantity</TableCell>
                          <TableCell align="center">Stock Health</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {paginatedInventory.map((item) => {
                          const avail = item.totalQuantity - item.reservedQuantity - item.assignedQuantity
                          const isLow = item.lowStock || (item.totalQuantity > 0 && avail / item.totalQuantity <= 0.15)

                          return (
                            <TableRow key={item.id} hover>
                              <TableCell>
                                <Typography fontWeight={600} variant="body2">{item.resourceName}</Typography>
                              </TableCell>
                              <TableCell>
                                <Chip label={item.category} size="small" variant="outlined" />
                              </TableCell>
                              <TableCell>
                                <Typography variant="caption" color="text.secondary">{item.unit}</Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={500}>{item.warehouseName}</Typography>
                                <Typography variant="caption" color="text.secondary">{item.city}, {item.state}</Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2">{item.totalQuantity.toLocaleString()} {item.unit}</Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" color="text.secondary">{item.reservedQuantity.toLocaleString()}</Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" color="text.secondary">{item.assignedQuantity.toLocaleString()}</Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" fontWeight={700} color={isLow ? 'error.main' : 'success.main'}>
                                  {avail.toLocaleString()} {item.unit}
                                </Typography>
                              </TableCell>
                              <TableCell align="center">
                                {isLow ? (
                                  <Chip
                                    icon={<WarningAmberIcon sx={{ '&&': { fontSize: 16 } }} />}
                                    label="Low Stock (<15%)"
                                    size="small"
                                    color="warning"
                                    variant="filled"
                                  />
                                ) : (
                                  <Chip
                                    icon={<CheckCircleIcon sx={{ '&&': { fontSize: 16 } }} />}
                                    label="Optimal"
                                    size="small"
                                    color="success"
                                    variant="outlined"
                                  />
                                )}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  <TablePagination
                    component="div"
                    count={inventoryList.length}
                    page={invPage}
                    onPageChange={(_, p) => setInvPage(p)}
                    rowsPerPage={invRowsPerPage}
                    onRowsPerPageChange={(e) => {
                      setInvRowsPerPage(parseInt(e.target.value, 10))
                      setInvPage(0)
                    }}
                    rowsPerPageOptions={[10, 25, 50, 100]}
                  />
                </>
              )}
            </SectionCard>
          </>
        )}

        {/* ================= TAB B: WAREHOUSE MANAGEMENT ================= */}
        {tab === 1 && (
          <>
            {whLoading ? (
              <StatsSkeleton />
            ) : (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2, mb: 3 }}>
                <StatCard
                  icon={<StoreIcon />}
                  value={whStats.totalWarehouses}
                  label="Total Warehouses"
                  color="primary.main"
                />
                <StatCard
                  icon={<CheckCircleIcon />}
                  value={whStats.activeWarehouses}
                  label="Active Warehouses"
                  color="success.main"
                />
                <StatCard
                  icon={<WarningAmberIcon />}
                  value={whStats.lowStockWarehouses}
                  label="Warehouses with Low-Stock Items"
                  color="warning.main"
                />
              </Box>
            )}

            {/* Warehouse Map */}
            <SectionCard
              title="Regional Warehouses Geospatial Distribution"
              subtitle={`Interactive map showing ${warehouseLocations.length} warehouse locations across India`}
              sx={{ mb: 3, height: 'auto', alignSelf: 'start' }}
            >
              <MapView locations={warehouseLocations} center={mapCenter} zoom={mapZoom} height="500px" />
            </SectionCard>

            {/* Warehouse Directory */}
            <SectionCard
              title="Warehouses Directory"
              subtitle={`${warehouses.length} warehouse facilities registered in database`}
              sx={{ height: 'auto' }}
            >
              {/* Filter Bar */}
              <Paper sx={{ p: 2, mb: 3, borderRadius: 2, backgroundColor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                <Box component="form" onSubmit={handleWhSearchSubmit} sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
                  <TextField
                    size="small"
                    label="Search Warehouse or Address"
                    value={whSearch}
                    onChange={(e) => setWhSearch(e.target.value)}
                    sx={{ flex: { xs: '1 1 100%', sm: '1 1 240px' } }}
                  />

                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <InputLabel>State</InputLabel>
                    <Select
                      value={whStateFilter}
                      label="State"
                      onChange={(e) => setWhStateFilter(e.target.value)}
                    >
                      <MenuItem value="ALL">All States</MenuItem>
                      {statesList.map(st => (
                        <MenuItem key={st} value={st}>{st}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 160 }}>
                    <InputLabel>City</InputLabel>
                    <Select
                      value={whCityFilter}
                      label="City"
                      onChange={(e) => setWhCityFilter(e.target.value)}
                    >
                      <MenuItem value="ALL">All Cities</MenuItem>
                      {citiesList.map(c => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl size="small" sx={{ minWidth: 150 }}>
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={whStatusFilter}
                      label="Status"
                      onChange={(e) => setWhStatusFilter(e.target.value)}
                    >
                      <MenuItem value="ALL">All Statuses</MenuItem>
                      <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                      <MenuItem value="INACTIVE">INACTIVE</MenuItem>
                    </Select>
                  </FormControl>

                  <Button
                    variant="contained"
                    type="submit"
                    startIcon={<SearchIcon />}
                    disabled={whListLoading}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    Search
                  </Button>

                  <Button
                    variant="outlined"
                    color="inherit"
                    startIcon={<ClearIcon />}
                    onClick={handleWhReset}
                    sx={{ textTransform: 'none' }}
                  >
                    Reset
                  </Button>
                </Box>
              </Paper>

              {whListLoading ? (
                <TableSkeleton />
              ) : warehouses.length === 0 ? (
                <EmptyState
                  title="No warehouses found"
                  message="No warehouse records matched your search criteria, or no records exist in the database."
                />
              ) : (
                <>
                  <TableContainer sx={{ mx: -1.5, width: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Warehouse Name</TableCell>
                          <TableCell>City & State</TableCell>
                          <TableCell>Address</TableCell>
                          <TableCell align="center">Status</TableCell>
                          <TableCell>Stock Summary</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {paginatedWarehouses.map((wh) => (
                          <TableRow
                            key={wh.id}
                            hover
                            sx={{ cursor: 'pointer' }}
                            onClick={() => handleWarehouseClick(wh)}
                          >
                            <TableCell>
                              <Typography fontWeight={600} variant="body2" color="primary.main">
                                {wh.name}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">{wh.city}, {wh.state}</Typography>
                            </TableCell>
                            <TableCell sx={{ maxWidth: 240 }}>
                              <Typography variant="caption" color="text.secondary" noWrap display="block">
                                {wh.address || '—'}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Chip
                                label={wh.status}
                                size="small"
                                color={wh.status === 'ACTIVE' ? 'success' : 'default'}
                                variant={wh.status === 'ACTIVE' ? 'filled' : 'outlined'}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="caption" color="text.secondary">
                                Click to view 6 relief stock records
                              </Typography>
                            </TableCell>
                            <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                              <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                                <Tooltip title="View Warehouse Stock Details">
                                  <IconButton size="small" color="primary" onClick={() => handleWarehouseClick(wh)}>
                                    <VisibilityIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Locate on Map">
                                  <IconButton size="small" color="secondary" onClick={() => handleLocateWarehouse(wh)}>
                                    <LocationOnIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  <TablePagination
                    component="div"
                    count={warehouses.length}
                    page={whPage}
                    onPageChange={(_, p) => setWhPage(p)}
                    rowsPerPage={whRowsPerPage}
                    onRowsPerPageChange={(e) => {
                      setWhRowsPerPage(parseInt(e.target.value, 10))
                      setWhPage(0)
                    }}
                    rowsPerPageOptions={[10, 25, 50, 100]}
                  />
                </>
              )}
            </SectionCard>
          </>
        )}

        {/* Warehouse Detail & Stock Breakdown Modal Dialog */}
        <Dialog
          open={warehouseModalOpen}
          onClose={() => setWarehouseModalOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>
            {selectedWarehouse?.name || 'Warehouse Facility Details'}
          </DialogTitle>
          <DialogContent dividers>
            {selectedWarehouse && (
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2 }}>
                  <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' } }}>
                    <Typography variant="caption" color="text.secondary">Facility Address</Typography>
                    <Typography variant="body1" fontWeight={500}>{selectedWarehouse.address || 'Address not listed'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Location</Typography>
                    <Typography variant="body2">{selectedWarehouse.city}, {selectedWarehouse.state}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Status</Typography>
                    <Box sx={{ mt: 0.5 }}>
                      <Chip label={selectedWarehouse.status} size="small" color="success" />
                    </Box>
                  </Box>
                  <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' } }}>
                    <Typography variant="caption" color="text.secondary">Geographic Coordinates</Typography>
                    <Typography variant="body2" fontFamily="monospace">
                      Lat: {selectedWarehouse.latitude?.toFixed(6)}, Lon: {selectedWarehouse.longitude?.toFixed(6)}
                    </Typography>
                  </Box>
                </Box>

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
                  Inventory Stock Records for {selectedWarehouse.name}
                </Typography>

                {stockModalLoading ? (
                  <TableSkeleton />
                ) : warehouseStockRecords.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No resource stock records found for this warehouse facility.
                  </Typography>
                ) : (
                  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
                    <Table size="small">
                      <TableHead sx={{ backgroundColor: 'action.hover' }}>
                        <TableRow>
                          <TableCell>Resource Name</TableCell>
                          <TableCell>Category</TableCell>
                          <TableCell align="right">Total</TableCell>
                          <TableCell align="right">Reserved</TableCell>
                          <TableCell align="right">Assigned</TableCell>
                          <TableCell align="right">Available</TableCell>
                          <TableCell align="center">Stock Health</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {warehouseStockRecords.map((stock) => {
                          const avail = stock.totalQuantity - stock.reservedQuantity - stock.assignedQuantity
                          const isLow = stock.lowStock || (stock.totalQuantity > 0 && avail / stock.totalQuantity <= 0.15)

                          return (
                            <TableRow key={stock.id} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>{stock.resourceName}</Typography>
                              </TableCell>
                              <TableCell>
                                <Chip label={stock.category} size="small" variant="outlined" />
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2">{stock.totalQuantity.toLocaleString()} {stock.unit}</Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" color="text.secondary">{stock.reservedQuantity.toLocaleString()}</Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" color="text.secondary">{stock.assignedQuantity.toLocaleString()}</Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" fontWeight={700} color={isLow ? 'error.main' : 'success.main'}>
                                  {avail.toLocaleString()} {stock.unit}
                                </Typography>
                              </TableCell>
                              <TableCell align="center">
                                {isLow ? (
                                  <Chip
                                    icon={<WarningAmberIcon sx={{ '&&': { fontSize: 16 } }} />}
                                    label="Low Stock"
                                    size="small"
                                    color="warning"
                                  />
                                ) : (
                                  <Chip
                                    icon={<CheckCircleIcon sx={{ '&&': { fontSize: 16 } }} />}
                                    label="Optimal"
                                    size="small"
                                    color="success"
                                    variant="outlined"
                                  />
                                )}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            {selectedWarehouse && (
              <Button
                startIcon={<LocationOnIcon />}
                color="secondary"
                onClick={() => {
                  setWarehouseModalOpen(false)
                  handleLocateWarehouse(selectedWarehouse)
                }}
              >
                Locate on Map
              </Button>
            )}
            <Button onClick={() => setWarehouseModalOpen(false)} variant="contained">
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  )
}
