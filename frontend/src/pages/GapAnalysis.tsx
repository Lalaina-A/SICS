import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Grid,
  Paper,
  Typography,
  Button,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import { useState, useEffect } from "react";
import AnalyticsIcon from "@mui/icons-material/Analytics";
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
  user_id?: string;
  username?: string;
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

const GapAnalysis = () => {
  const { user } = useAuthStore();
  const [gapData, setGapData] = useState<GapData | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [days, setDays] = useState<number>(30);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const isManager = user?.role === "ADMIN" || user?.role === "MANAGER";
  const queryUserId = isManager ? "all" : user?.id ?? "";

  useEffect(() => {
    if (user) {
      fetchData(days);
    }
  }, [user, days]);

  const fetchData = async (selectedDays: number) => {
    setLoading(true);
    setError(false);
    try {
      const [gapsRes, summaryRes] = await Promise.all([
        api.get(`/rag/analytics/gaps?user_id=${queryUserId}&days=${selectedDays}`),
        api.get(`/rag/analytics/summary?user_id=${queryUserId}&days=${selectedDays}`),
      ]);
      setGapData(gapsRes.data ?? null);
      setSummary(summaryRes.data ?? null);
    } catch (err) {
      console.error("Failed to fetch gap analysis data:", err);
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
        { label: "Gap Percentage", value: `${summary.gap_percentage.toFixed(1)}%`, color: "#d29922" },
        { label: "Avg Confidence", value: `${(summary.avg_confidence * 100).toFixed(1)}%`, color: "#3fb950" },
      ]
    : [];

  return (
    <SicsPageContainer>
      <SicsSectionHeader
        title="Gap Analysis"
        icon={<AnalyticsIcon />}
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
                icon={<AnalyticsIcon />}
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
            Failed to load gap analysis. Please try again later.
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
          icon={<AnalyticsIcon />}
          title="No knowledge gaps detected"
          description="Great job! Your document collection covers the queries well."
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                {isManager && <TableCell>User</TableCell>}
                <TableCell>Query</TableCell>
                <TableCell>Reason</TableCell>
                <TableCell>Timestamp</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedGaps.map((gap, idx) => (
                <TableRow key={idx} hover>
                  {isManager && (
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {gap.username || (gap.user_id ? gap.user_id.slice(0, 8) + "..." : "—")}
                    </TableCell>
                  )}
                  <TableCell sx={{ maxWidth: 420, wordBreak: "break-word" }}>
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
};

export default GapAnalysis;
