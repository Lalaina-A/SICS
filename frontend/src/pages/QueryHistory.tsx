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
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import { useState, useEffect } from "react";
import HistoryIcon from "@mui/icons-material/History";
import api from "../api/client";
import { useAuthStore } from "../store/authStore";

interface RecentGap {
  query: string;
  reason: string;
  timestamp: string;
}

interface GapData {
  user_id: number;
  total_gaps: number;
  gap_reasons: Record<string, number>;
  recent_gaps: RecentGap[];
}

interface SummaryData {
  total_queries: number;
  gap_queries: number;
  gap_percentage: number;
  avg_confidence: number;
  top_gaps: { reason: string; count: number }[];
  date_range: string;
}

export default function QueryHistory() {
  const { user } = useAuthStore();
  const [days, setDays] = useState<number>(30);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [gapData, setGapData] = useState<GapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (user) {
      fetchData(days);
    }
  }, [user, days]);

  const fetchData = async (selectedDays: number) => {
    setLoading(true);
    setError(false);
    try {
      const [summaryRes, gapsRes] = await Promise.all([
        api.get(
          `/rag/analytics/summary?user_id=${user!.id}&days=${selectedDays}`,
        ),
        api.get(`/rag/analytics/gaps?user_id=${user!.id}&days=${selectedDays}`),
      ]);
      setSummary(summaryRes.data ?? null);
      setGapData(gapsRes.data ?? null);
    } catch (err) {
      console.error("Failed to fetch query history:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const recentGaps: RecentGap[] = gapData?.recent_gaps ?? [];

  const statCards = summary
    ? [
        { label: "Total Queries", value: summary.total_queries },
        { label: "Gap Queries", value: summary.gap_queries },
        {
          label: "Gap %",
          value: `${summary.gap_percentage.toFixed(1)}%`,
        },
        {
          label: "Avg Confidence",
          value: `${(summary.avg_confidence * 100).toFixed(1)}%`,
        },
      ]
    : [];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header row */}
      <Box
        sx={{
          mb: 3,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            component="h1"
            sx={{ display: "flex", alignItems: "center", gap: 1 }}
          >
            <HistoryIcon />
            Query History
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Your RAG query activity and detected knowledge gaps
          </Typography>
        </Box>

        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Period</InputLabel>
          <Select
            value={String(days)}
            label="Period"
            onChange={(e: SelectChangeEvent) => setDays(Number(e.target.value))}
          >
            <MenuItem value="7">Last 7 days</MenuItem>
            <MenuItem value="30">Last 30 days</MenuItem>
            <MenuItem value="90">Last 90 days</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Stat cards — render even while table is loading if we already have data */}
      {summary && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {statCards.map(({ label, value }) => (
            <Grid item xs={12} sm={6} md={3} key={label}>
              <Card sx={{ borderRadius: 2, height: "100%" }}>
                <CardContent>
                  <Typography
                    color="textSecondary"
                    gutterBottom
                    variant="body2"
                  >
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

      {/* Main content area */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Paper sx={{ p: 4, textAlign: "center", borderRadius: 2 }}>
          <Typography color="error">
            Failed to load query history. Please try again later.
          </Typography>
        </Paper>
      ) : recentGaps.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: "center", borderRadius: 2 }}>
          <HistoryIcon sx={{ fontSize: 48, color: "text.disabled", mb: 2 }} />
          <Typography variant="h6" color="textSecondary" gutterBottom>
            No gap queries found
          </Typography>
          <Typography variant="body2" color="textSecondary">
            No knowledge gap queries were detected in the last {days} days.
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                <TableCell sx={{ fontWeight: 600 }}>Query</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Gap Reason</TableCell>
                <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                  Timestamp
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recentGaps.map((gap, idx) => (
                <TableRow key={idx} hover>
                  <TableCell sx={{ maxWidth: 480, wordBreak: "break-word" }}>
                    {gap.query}
                  </TableCell>
                  <TableCell>{gap.reason}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {new Date(gap.timestamp).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
}
