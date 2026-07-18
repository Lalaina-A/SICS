import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Grid,
  Paper,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Button,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import { useState, useEffect } from "react";
import HistoryIcon from "@mui/icons-material/History";
import RefreshIcon from "@mui/icons-material/Refresh";
import api from "../api/client";
import { useAuthStore } from "../store/authStore";
import {
  SicsPageContainer,
  SicsSectionHeader,
  SicsStatCard,
  SicsLoadingState,
  SicsEmptyState,
} from "../components/sics";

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

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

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

  const paginatedGaps = recentGaps.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const statCards = summary
    ? [
        { label: "Total Queries", value: summary.total_queries, color: "#58a6ff" },
        { label: "Gap Queries", value: summary.gap_queries, color: "#f85149" },
        { label: "Gap %", value: `${summary.gap_percentage.toFixed(1)}%`, color: "#d29922" },
        { label: "Avg Confidence", value: `${(summary.avg_confidence * 100).toFixed(1)}%`, color: "#3fb950" },
      ]
    : [];

  return (
    <SicsPageContainer>
      <SicsSectionHeader
        title="Query History"
        subtitle="Your RAG query activity and detected knowledge gaps"
        icon={<HistoryIcon />}
        action={
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Period</InputLabel>
            <Select
              value={String(days)}
              label="Period"
              onChange={(e: SelectChangeEvent) =>
                setDays(Number(e.target.value))
              }
            >
              <MenuItem value="7">Last 7 days</MenuItem>
              <MenuItem value="30">Last 30 days</MenuItem>
              <MenuItem value="90">Last 90 days</MenuItem>
            </Select>
          </FormControl>
        }
      />

      {summary && (
        <Grid container spacing={2}>
          {statCards.map((card) => (
            <Grid item xs={12} sm={6} md={3} key={card.label}>
              <SicsStatCard
                title={card.label}
                value={card.value}
                icon={<HistoryIcon />}
                color={card.color}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {loading ? (
        <SicsLoadingState />
      ) : error ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography color="error" sx={{ mb: 2 }}>
            Failed to load query history. Please try again later.
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => fetchData(days)}
          >
            Retry
          </Button>
        </Paper>
      ) : recentGaps.length === 0 ? (
        <SicsEmptyState
          icon={<HistoryIcon />}
          title="No gap queries found"
          description={`No knowledge gap queries were detected in the last ${days} days.`}
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Query</TableCell>
                <TableCell>Gap Reason</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>Timestamp</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedGaps.map((gap, idx) => (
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
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={recentGaps.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        </TableContainer>
      )}
    </SicsPageContainer>
  );
}
