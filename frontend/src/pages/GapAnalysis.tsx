import { Container, Paper, Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, CircularProgress, Grid, Card, CardContent } from '@mui/material'
import { useState, useEffect } from 'react'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import api from '../api/client'

interface Gap {
  id: number
  category: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  affected_queries: number
  detected_at: string
}

interface GapStats {
  total_gaps_detected: number
  gaps_by_severity?: Record<string, number>
}

const GapAnalysis = () => {
  const [gaps, setGaps] = useState<Gap[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<GapStats | null>(null)

  useEffect(() => {
    fetchGaps()
    fetchStats()
  }, [])

  const fetchGaps = async () => {
    try {
      const response = await api.get('/analytics/gaps')
      setGaps(response.data || [])
    } catch (error) {
      console.error('Failed to fetch gaps:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await api.get('/analytics/summary')
      setStats((response.data ?? null) as GapStats | null)
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, 'error' | 'warning' | 'info' | 'success' | 'default'> = {
      critical: 'error',
      high: 'warning',
      medium: 'info',
      low: 'success',
    }
    return colors[severity] || 'default'
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          <AnalyticsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          Gap Analysis
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Knowledge gaps in your document collection
        </Typography>
      </Box>

      {stats && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Gaps
                </Typography>
                <Typography variant="h5">{stats.total_gaps_detected}</Typography>
              </CardContent>
            </Card>
          </Grid>
          {stats.gaps_by_severity &&
            Object.entries(stats.gaps_by_severity).map(([severity, count]) => (
              <Grid item xs={12} sm={6} md={3} key={severity}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" gutterBottom sx={{ textTransform: 'capitalize' }}>
                      {severity}
                    </Typography>
                    <Typography variant="h5">{count}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
        </Grid>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : gaps.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="textSecondary">No knowledge gaps detected. Great job!</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell>Category</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Severity</TableCell>
                <TableCell align="right">Affected Queries</TableCell>
                <TableCell>Detected</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {gaps.map((gap) => (
                <TableRow key={gap.id} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{gap.category}</TableCell>
                  <TableCell>{gap.description}</TableCell>
                  <TableCell>
                    <Chip
                      label={gap.severity}
                      size="small"
                      color={getSeverityColor(gap.severity)}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="right">{gap.affected_queries}</TableCell>
                  <TableCell>{new Date(gap.detected_at).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  )
}

export default GapAnalysis
