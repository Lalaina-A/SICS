import { Container, Box, Typography, Grid, Card, CardContent, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Tabs, Tab, CircularProgress } from '@mui/material'
import { useState, useEffect } from 'react'
import SettingsIcon from '@mui/icons-material/Settings'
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

const AdminDashboard = () => {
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

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          <SettingsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          Admin Dashboard
        </Typography>
        <Typography variant="body2" color="textSecondary">
          System management and monitoring
        </Typography>
      </Box>

      {/* Overview Cards */}
      {overview && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Today's Logs
                </Typography>
                <Typography variant="h5">{overview.today?.logs_count || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Gaps Detected
                </Typography>
                <Typography variant="h5">{overview.today?.gaps_detected || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Active Users
                </Typography>
                <Typography variant="h5">{overview.system_status?.active_users || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Response Time
                </Typography>
                <Typography variant="h5">
                  {(overview.system_status?.avg_response_time || 0).toFixed(2)}ms
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Service Health */}
      <Paper sx={{ mb: 3 }}>
        <Box sx={{ p: 2, borderBottom: '1px solid #eee' }}>
          <Typography variant="h6">Service Health Status</Typography>
        </Box>
        <Box sx={{ p: 2 }}>
          {Object.entries(serviceHealth).map(([service, health]) => (
            <Box
              key={service}
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                py: 1,
                px: 2,
                borderBottom: '1px solid #eee',
                '&:last-child': { borderBottom: 'none' },
              }}
            >
              <Typography variant="body2">{service}</Typography>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundColor: getHealthColor(health.status),
                  }}
                />
                <Typography
                  variant="body2"
                  sx={{
                    color: getHealthColor(health.status),
                    fontWeight: 500,
                    minWidth: 100,
                    textAlign: 'right',
                  }}
                >
                  {health.status}
                </Typography>
                {health.response_time && (
                  <Typography variant="caption" color="textSecondary" sx={{ minWidth: 70, textAlign: 'right' }}>
                    {health.response_time.toFixed(2)}s
                  </Typography>
                )}
              </Box>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Tabs for Audit Logs */}
      <Paper>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
          <Tab label="Audit Logs" />
          <Tab label="Gap Analysis" />
          <Tab label="Performance" />
        </Tabs>

        <Box sx={{ p: 2 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : tabValue === 0 ? (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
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
                            backgroundColor: log.status === 'success' ? '#e8f5e9' : '#ffebee',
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
    </Container>
  )
}

export default AdminDashboard
