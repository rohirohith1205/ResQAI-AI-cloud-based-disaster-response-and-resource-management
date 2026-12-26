import React from 'react'
import { Box, Paper } from '@mui/material'
import CorporateFareIcon from '@mui/icons-material/CorporateFare'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import PageHeader from '../components/PageHeader'
import SectionCard from '../components/SectionCard'
import EmptyState from '../components/EmptyState'

export default function NGOCoordination() {
  return (
    <Box sx={{ display: 'flex' }}>
      <Sidebar />
      <Box
        component="main"
        sx={{
          flex: 1,
          p: { xs: 2, md: 3 },
          backgroundColor: 'background.default',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <PageHeader
          title="NGO Coordination"
          subtitle="Coordinate relief missions with non-governmental organizations and relief partners"
        />

        <SectionCard title="Registered NGOs & Coordination Requests" sx={{ flex: 1, mb: 3 }}>
          <Paper variant="outlined" sx={{ py: 6, borderRadius: 2, textAlign: 'center' }}>
            <EmptyState
              icon={<CorporateFareIcon sx={{ fontSize: 44, color: 'text.secondary' }} />}
              title="No NGO Data Available"
              message="No NGO coordination records or partner organizations are currently registered."
            />
          </Paper>
        </SectionCard>

        <Footer />
      </Box>
    </Box>
  )
}

