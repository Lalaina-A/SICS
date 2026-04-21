import { Box, Typography, Grid, Card, CardContent, useTheme } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import ChatIcon from '@mui/icons-material/Chat'
import FolderIcon from '@mui/icons-material/Folder'
import SmartToyIcon from '@mui/icons-material/SmartToy'

export default function Dashboard() {
  const theme = useTheme()
  const navigate = useNavigate()

  const quickActions = [
    { title: 'Ask Assistant', description: 'Query your documents with RAG', icon: <SmartToyIcon sx={{ fontSize: 40 }} />, color: '#7c3aed', path: '/rag' },
    { title: 'Team Chat', description: 'Collaborate with your channels', icon: <ChatIcon sx={{ fontSize: 40 }} />, color: '#ec407a', path: '/chat' },
    { title: 'My Documents', description: 'Upload or manage files', icon: <FolderIcon sx={{ fontSize: 40 }} />, color: '#2196f3', path: '/documents' },
  ]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, p: 2 }}>
      <Box>
        <Typography variant="h4" fontWeight="700" gutterBottom>
          Welcome Back
        </Typography>
        <Typography variant="body1" color="text.secondary">
          What would you like to do today?
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {quickActions.map((action) => (
          <Grid item xs={12} md={4} key={action.title}>
            <Card
              onClick={() => navigate(action.path)}
              sx={{
                borderRadius: '24px',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                border: `1px solid ${theme.palette.divider}`,
                boxShadow: theme.palette.mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.2)' : '0 4px 20px rgba(0,0,0,0.05)',
                '&:hover': {
                  transform: 'translateY(-6px)',
                  boxShadow: theme.palette.mode === 'dark' ? `0 12px 32px ${action.color}33` : `0 12px 32px ${action.color}40`,
                }
              }}>
              <CardContent sx={{ p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 2 }}>
                <Box sx={{
                  bgcolor: `${action.color}15`,
                  color: action.color,
                  p: 2,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {action.icon}
                </Box>
                <Box>
                  <Typography variant="h6" fontWeight="700" gutterBottom>{action.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{action.description}</Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}