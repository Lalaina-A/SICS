import {
  Container,
  Paper,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Grid,
  Card,
  CardContent,
} from '@mui/material'
import { useState, useEffect } from 'react'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

interface RecentGap {
  query: string
  reason: string
  timestamp: string
}

interface GapData {
  user_id: number
  total_gaps: number
  gap_reasons: Record<string, number>
  recent_gaps: RecentGap[]
}

interface SummaryData {
  total_queries: number
  gap_queries: number
  gap_percentage: number
  avg_confidence: number
  top_gaps: { reason: string; count: number }[]
  date_range: string
}

const GapAnalysis = () => {
  const { user } = useAuthStore()
  const [gapData, setGapData] = useState<GapData | null>(null)
  const [summary, setSummary] = useState<SummaryData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [gapsRes, summaryRes] = await Promise.all([
        api.get(`/rag/analytics/gaps?user_id=${user!.id}&days=30`),
        api.get(`/rag/analytics/summary?user_id=${user!.id}&days=30`),
      ])
      setGapData(gapsRes.data ?? null)
      setSummary(summaryRes.data ?? null)
    } catch (error) {
      console.error('Failed to fetch gap analysis data:', error)
    } finally {
      setLoading(false)
    }
  }

  const recentGaps: RecentGap[] = gapData?.recent_gaps ?? []

  const statCards = summary
    ? [
        { label: 'Total Queries', value: summary.total_queries },
        { label: 'Gap Queries', value: summary.gap_queries },
        {
          label: 'Gap Percentage',
          value: `${summary.gap_percentage.toFixed(1)}%`,
        },
        {
          label: 'Avg Confidence',
          value: `${(summary.avg_confidence * 100).toFixed(1)}%`,
        },
      ]
    : []

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AnalyticsIcon />
          Gap Analysis
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Knowledge gaps detected in your document collection
        </Typography>
      </Box>

      {summary && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {statCards.map(({ label, value }) => (
            <Grid item xs={12} sm={6} md={3} key={label}>
              <Card sx={{ borderRadius: 2, height: '100%' }}>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom variant="body2">
                    {label}
                  </Typography>
                  <Typography variant="h5" fontWeight={600}>
                    {value}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
          <CircularProgress />
        </Box>
      ) : recentGaps.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <Typography color="textSecondary">No knowledge gaps detected. Great job!</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                <TableCell sx={{ fontWeight: 600 }}>Query</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Reason</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Timestamp</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recentGaps.map((gap, idx) => (
                <TableRow key={idx} hover>
                  <TableCell sx={{ maxWidth: 420, wordBreak: 'break-word' }}>
                    {gap.query}
                  </TableCell>
                  <TableCell>{gap.reason}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {new Date(gap.timestamp).toLocaleString()}
                  </TableCell>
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
