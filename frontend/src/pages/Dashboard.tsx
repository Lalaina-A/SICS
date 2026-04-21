import { Grid, Card, CardContent, Typography, Box, useTheme } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import ChatIcon from '@mui/icons-material/Chat'
import FileUploadIcon from '@mui/icons-material/FileUpload'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import SmartToyIcon from '@mui/icons-material/SmartToy'

const Dashboard = () => {
  const navigate = useNavigate()
  const theme = useTheme()

  const features = [
    {
      title: 'RAG Chat',
      description: 'Ask questions',
      icon: <SmartToyIcon sx={{ fontSize: 32 }} />,
      action: () => navigate('/rag'),
      bgLight: '#f3e5f5',
      bgDark: '#2d1b40',
      iconBg: '#7c3aed',
      iconColor: '#ffffff'
    },
    {
      title: 'Real-time Chat',
      description: 'Team messaging',
      icon: <ChatIcon sx={{ fontSize: 32 }} />,
      action: () => navigate('/chat'),
      bgLight: '#fce4ec',
      bgDark: '#3d1d2b',
      iconBg: '#ec407a',
      iconColor: '#ffffff'
    },
    {
      title: 'Documents',
      description: 'Upload files',
      icon: <FileUploadIcon sx={{ fontSize: 32 }} />,
      action: () => navigate('/documents'),
      bgLight: '#e3f2fd',
      bgDark: '#1a2a42',
      iconBg: '#2196f3',
      iconColor: '#ffffff'
    },
    {
      title: 'Gap Analysis',
      description: 'View insights',
      icon: <AnalyticsIcon sx={{ fontSize: 32 }} />,
      action: () => navigate('/gaps'),
      bgLight: '#fff9c4',
      bgDark: '#3d3a1f',
      iconBg: '#fbc02d',
      iconColor: '#1d1b20'
    },
  ]

  return (
    <Box sx={{ p: 3, backgroundColor: theme.palette.background.default, minHeight: '100vh', position: 'relative' }}>
      {/* Subtle background */}
      <Box
        sx={{
          position: 'absolute',
          top: -200,
          right: -200,
          width: 600,
          height: 600,
          borderRadius: '50%',
          background: theme.palette.mode === 'dark'
            ? 'radial-gradient(circle, rgba(124, 58, 237, 0.05) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(124, 58, 237, 0.03) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <Box sx={{ mb: 5, position: 'relative', zIndex: 1 }}>
        <Typography variant="h4" fontWeight="700" sx={{ color: theme.palette.text.primary, letterSpacing: '-0.5px' }}>
          Welcome back
        </Typography>
      </Box>

      <Grid container spacing={2.5} sx={{ position: 'relative', zIndex: 1 }}>
        {features.map((feature, index) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
            <Card
              onClick={feature.action}
              sx={{
                height: '100%',
                borderRadius: '32px',
                backgroundColor: theme.palette.mode === 'dark' ? feature.bgDark : feature.bgLight,
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: theme.palette.mode === 'dark'
                  ? '0 4px 16px rgba(0, 0, 0, 0.3)'
                  : '0 4px 16px rgba(0, 0, 0, 0.08)',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: theme.palette.mode === 'dark'
                    ? 'none'
                    : 'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)',
                  pointerEvents: 'none',
                  transition: 'opacity 0.3s ease',
                },
                '&:hover': {
                  transform: 'translateY(-6px)',
                  boxShadow: theme.palette.mode === 'dark'
                    ? '0 12px 32px rgba(0, 0, 0, 0.5)'
                    : '0 12px 32px rgba(0, 0, 0, 0.12)',
                  '& .icon-wrapper': {
                    transform: 'scale(1.12)',
                  },
                },
                '&:active': {
                  transform: 'scale(0.97)',
                }
              }}
            >
              <CardContent sx={{ p: 2.5, position: 'relative', zIndex: 1 }}>
                <Box
                  className="icon-wrapper"
                  sx={{
                    mb: 2,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 56,
                    height: 56,
                    borderRadius: '20px',
                    backgroundColor: feature.iconBg,
                    color: feature.iconColor,
                    transition: 'transform 0.3s cubic-bezier(0.2, 0, 0, 1)',
                    boxShadow: `0 4px 12px ${feature.iconBg}40`,
                  }}
                >
                  {feature.icon}
                </Box>
                <Typography
                  variant="h6"
                  component="h2"
                  fontWeight="700"
                  sx={{
                    color: theme.palette.text.primary,
                    mb: 0.5,
                    letterSpacing: '-0.3px',
                    fontSize: '1rem'
                  }}
                  gutterBottom
                >
                  {feature.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: theme.palette.text.secondary,
                    fontWeight: 500,
                    lineHeight: 1.4,
                    fontSize: '0.875rem'
                  }}
                >
                  {feature.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}

export default Dashboard
