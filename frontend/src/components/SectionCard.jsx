import { Box, Card, CardContent, Typography, IconButton, Tooltip } from '@mui/material'
import MoreVertIcon from '@mui/icons-material/MoreVert'

export default function SectionCard({ title, subtitle, action, actions, children, icon: Icon, spacing = 0, sx = {}, contentSx = {} }) {
  const header = title || actions || action
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', ...sx }}>
      {header && (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, pt: 1.5, pb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
            {Icon && (
              <Box
                aria-hidden
                sx={{
                  width: 32, height: 32, borderRadius: 1.5, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', bgcolor: 'action.hover', color: 'primary.main', flexShrink: 0,
                }}
              >
                <Icon sx={{ fontSize: 18 }} />
              </Box>
            )}
            <Box sx={{ minWidth: 0 }}>
              {title && <Typography variant="subtitle1" fontWeight={700} noWrap sx={{ lineHeight: 1.3 }}>{title}</Typography>}
              {subtitle && <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', lineHeight: 1.2 }}>{subtitle}</Typography>}
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {action}
            {actions?.map((a, i) => (
              <Tooltip key={i} title={a.title || ''}>
                <IconButton size="small" aria-label={a.title || 'action'} onClick={a.onClick}>
                  {a.icon || <MoreVertIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            ))}
          </Box>
        </Box>
      )}
      <CardContent sx={{ pt: header ? 0.5 : 1.75, pb: 1.75, px: 2, flex: 1, '&:last-child': { pb: 1.75 }, ...contentSx }}>
        {children}
      </CardContent>
    </Card>
  )
}
