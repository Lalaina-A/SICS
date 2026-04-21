import { Box, Typography, Grid, Paper, Card, CardContent, Divider, useTheme, Avatar, List, ListItem, ListItemAvatar, ListItemText, CircularProgress, Tabs, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material'
import ChatIcon from '@mui/icons-material/Chat'
import InsightsIcon from '@mui/icons-material/Insights'
import ArticleIcon from '@mui/icons-material/Article'
import SettingsIcon from '@mui/icons-material/Settings'
import { useState, useEffect } from 'react'
import api from '../api/client'

interface AuditLog {
  id: number
  user_id: number
  action: string
  resource_type: string
  status: string
  created_at: string
}

interface ServiceHealth {
  status: string
  response_time?: number
}

export default function AdminDashboard() {
  const theme = useTheme()
  const [tabValue, setTabValue] = useState(0)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [serviceHealth, setServiceHealth] = useState<Record<string, ServiceHealth>>({})
  const [overview, setOverview] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAdminData()
  }, [tabValue])

  const fetchAdminData = async () => {
    try {
      setLoading(true)
      const [logsRes, healthRes, overviewRes] = await Promise.all([
        api.get('/audit/logs?limit=10'),
        api.get('/health/services'),
        api.get('/dashboard/overview'),
      ])

      setAuditLogs(logsRes.data || [])
      setServiceHealth(healthRes.data?.services || {})
      setOverview(overviewRes.data || {})
    } catch (error) {
      console.error('Failed to fetch admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getHealthColor = (status: string) => {
    const colors: Record<string, string> = {
      healthy: '#2e7d32',
      unhealthy: '#c62828',
      unreachable: '#f57c00',
    }
    return colors[status] || '#666'
  }

  const stats = [
    { title: 'Today\'s Logs', value: overview?.today?.logs_count || '0', icon: <ArticleIcon />, color: '#4caf50' },
    { title: 'Gaps Detected', value: overview?.today?.gaps_detected || '0', icon: <InsightsIcon />, color: '#f44336' },
    { title: 'Active Users', value: overview?.system_status?.active_users || '0', icon: <ChatIcon />, color: '#2196f3' },
    { title: 'Avg Response', value: `${(overview?.system_status?.avg_response_time || 0).toFixed(2)}ms`, icon: <SettingsIcon />, color: '#ff9800' },
  ]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, p: 2 }}>
      <Box sx={{ mb: 1 }}>
        <Typography variant="h4" fontWeight="700">
          Admin Dashboard
        </Typography>
        <Typography variant="body2" color="textSecondary">
          System administration and activity overview
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {stats.map((stat) => (
          <Grid item xs={12} sm={6} md={3} key={stat.title}>
            <Card sx={{
              borderRadius: '16px',
              boxShadow: theme.palette.mode === 'dark' ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.05)',
              border: `1px solid ${theme.palette.divider}`
            }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: `${stat.color}20`, color: stat.color, width: 56, height: 56 }}>
                  {stat.icon}
                </Avatar>
                <Box>
                  <Typography variant="body2" color="text.secondary" fontWeight="600">{stat.title}</Typography>
                  <Typography variant="h5" fontWeight="800">
                    {loading ? <CircularProgress size={20} /> : stat.value}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', minHeight: 400 }}>
            <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} sx={{ mb: 3 }}>
              <Tab label="Audit Logs" />
              <Tab label="Gap Analysis" />
              <Tab label="Performance" />
            </Tabs>

            <Box sx={{ minHeight: 300, overflow: 'auto' }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <CircularProgress />
                </Box>
              ) : tabValue === 0 ? (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ backgroundColor: theme.palette.action.hover }}>
                        <TableCell>Action</TableCell>
                        <TableCell>Resource</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Timestamp</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {auditLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell>{log.action}</TableCell>
                          <TableCell>{log.resource_type}</TableCell>
                          <TableCell>
                            <Box
                              sx={{
                                display: 'inline-block',
                                px: 1,
                                py: 0.5,
                                borderRadius: 1,
                                backgroundColor: log.status === 'success' ? 'rgba(46, 125, 50, 0.1)' : 'rgba(198, 40, 40, 0.1)',
                                color: log.status === 'success' ? '#2e7d32' : '#c62828',
                                fontSize: '0.85rem',
                              }}
                            >
                              {log.status}
                            </Box>
                          </TableCell>
                          <TableCell>{new Date(log.created_at).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                      {auditLogs.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} align="center">No logs found.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : tabValue === 1 ? (
                <Typography variant="body2" color="textSecondary">
                  Gap Analysis data loading...
                </Typography>
              ) : (
                <Typography variant="body2" color="textSecondary">
                  Performance metrics loading...
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 0, borderRadius: '16px', overflow: 'hidden', height: '100%' }}>
            <Box sx={{ p: 2.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="h6" fontWeight="700">Service Health</Typography>
            </Box>
            <List disablePadding>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <CircularProgress />
                </Box>
              ) : Object.entries(serviceHealth).map(([service, health], idx) => (
                <Box key={service}>
                  <ListItem sx={{ py: 2 }}>
                    <ListItemAvatar>
                      <Avatar sx={{
                        bgcolor: 'transparent',
                        border: `2px solid ${getHealthColor(health.status)}`,
                        width: 32,
                        height: 32
                      }}>
                        <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: getHealthColor(health.status) }} />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={service}
                      secondary={health.response_time ? `${health.response_time.toFixed(2)}s` : 'unknown'}
                      primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                    <Typography
                      variant="caption"
                      fontWeight="bold"
                      sx={{ color: getHealthColor(health.status) }}
                    >
                      {health.status.toUpperCase()}
                    </Typography>
                  </ListItem>
                  {idx < Object.entries(serviceHealth).length - 1 && <Divider />}
                </Box>
              ))}
              {!loading && Object.keys(serviceHealth).length === 0 && (
                <Typography variant="body2" sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
                  No service health data available.
                </Typography>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}