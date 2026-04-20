import { Container, Grid, Card, CardContent, Typography, Box, Button } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import ChatIcon from '@mui/icons-material/Chat'
import FileUploadIcon from '@mui/icons-material/FileUpload'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import SmartToyIcon from '@mui/icons-material/SmartToy'

const Dashboard = () => {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const features = [
    {
      title: 'RAG Chat',
      description: 'Ask questions to our AI powered by your documents',
      icon: <SmartToyIcon sx={{ fontSize: 40 }} />,
      action: () => navigate('/rag'),
      color: '#1976d2',
    },
    {
      title: 'Real-time Chat',
      description: 'Communicate with other team members',
      icon: <ChatIcon sx={{ fontSize: 40 }} />,
      action: () => navigate('/chat'),
      color: '#388e3c',
    },
    {
      title: 'Document Upload',
      description: 'Upload documents for knowledge base',
      icon: <FileUploadIcon sx={{ fontSize: 40 }} />,
      action: () => navigate('/documents'),
      color: '#f57c00',
    },
    {
      title: 'Gap Analysis',
      description: 'View identified knowledge gaps',
      icon: <AnalyticsIcon sx={{ fontSize: 40 }} />,
      action: () => navigate('/gaps'),
      color: '#7b1fa2',
    },
  ]

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom>
          Welcome, {user?.username}!
        </Typography>
        <Typography variant="subtitle1" color="textSecondary">
          Role: {user?.role} | Clearance Level: {user?.clearance_level}
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {features.map((feature, index) => (
          <Grid item xs={12} sm={6} md={6} key={index}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ color: feature.color, mb: 2 }}>
                  {feature.icon}
                </Box>
                <Typography variant="h6" component="h2" gutterBottom>
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="textSecondary" paragraph>
                  {feature.description}
                </Typography>
              </CardContent>
              <Box sx={{ p: 2 }}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={feature.action}
                  sx={{ backgroundColor: feature.color }}
                >
                  Go to {feature.title}
                </Button>
              </Box>
            </Card>
          </Grid>
        ))}

        {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
          <Grid item xs={12} sm={6} md={6}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 4,
                },
                backgroundColor: '#f5f5f5',
              }}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ color: '#d32f2f', mb: 2 }}>
                  <AnalyticsIcon sx={{ fontSize: 40 }} />
                </Box>
                <Typography variant="h6" component="h2" gutterBottom>
                  Admin Dashboard
                </Typography>
                <Typography variant="body2" color="textSecondary" paragraph>
                  View system metrics, audit logs, and manage the platform
                </Typography>
              </CardContent>
              <Box sx={{ p: 2 }}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => navigate('/admin')}
                  sx={{ backgroundColor: '#d32f2f' }}
                >
                  Admin Panel
                </Button>
              </Box>
            </Card>
          </Grid>
        )}
      </Grid>
    </Container>
  )
}

export default Dashboard
