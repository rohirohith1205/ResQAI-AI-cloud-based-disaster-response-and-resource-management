
import { Box } from '@mui/material'
import SectionCard from './SectionCard'

export default function ChartCard({ title, subtitle, children, height = 230, sx = {}, contentSx = {}, ...rest }) {
  return (
    <SectionCard
      title={title}
      subtitle={subtitle}
      sx={{
        height: 'auto',
        alignSelf: 'start',
        display: 'flex',
        flexDirection: 'column',
        ...sx
      }}
      contentSx={{
        pt: 0.5,
        pb: 1,
        px: 1.5,
        flex: '0 0 auto',
        display: 'flex',
        flexDirection: 'column',
        '&:last-child': { pb: 1 },
        ...contentSx
      }}
      {...rest}
    >
      <Box
        sx={{
          width: '100%',
          height,
          minHeight: height,
          position: 'relative',
          flex: '0 0 auto',
          '& .recharts-responsive-container': {
            width: '100% !important',
            height: '100% !important',
          }
        }}
      >
        {children}
      </Box>
    </SectionCard>
  )
}
