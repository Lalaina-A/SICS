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
  Chip,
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

interface QueryItem {
  id: string;
  user_id: string;
  username: string;
  query: string;
  answer: string | null;
  confidence: number | null;
  is_gap: boolean;
  gap_reason: string | null;
  timestamp: string | null;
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
  const [queries, setQueries] = useState<QueryItem[]>([]);
  const [totalQueries, setTotalQueries] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const isManager = user?.role === "ADMIN" || user?.role === "MANAGER";
  const queryUserId = isManager ? "all" : user?.id ?? "";

  useEffect(() => {
    if (user) {
      setPage(0);
      fetchData(days, 0, rowsPerPage);
    }
  }, [user, days]);

  useEffect(() => {
    if (user) {
      fetchData(days, page * rowsPerPage, rowsPerPage);
    }
  }, [page, rowsPerPage]);

  const fetchData = async (selectedDays: number, offset: number, limit: number) => {
    setLoading(true);
    setError(false);
    try {
      const [summaryRes, queriesRes] = await Promise.all([
        api.get(
          `/rag/analytics/summary?user_id=${queryUserId}&days=${selectedDays}`,
        ),
        api.get(
          `/rag/analytics/queries?user_id=${queryUserId}&days=${selectedDays}&limit=${limit}&offset=${offset}`,
        ),
      ]);
      setSummary(summaryRes.data ?? null);
      setQueries(queriesRes.data?.items ?? []);
      setTotalQueries(queriesRes.data?.total ?? 0);
    } catch (err) {
      console.error("Failed to fetch query history:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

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
            onClick={() => fetchData(days, page * rowsPerPage, rowsPerPage)}
          >
            Retry
          </Button>
        </Paper>
      ) : queries.length === 0 ? (
        <SicsEmptyState
          icon={<HistoryIcon />}
          title="No queries yet"
          description={`No queries were recorded in the last ${days} days.`}
        />
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                {isManager && <TableCell>User</TableCell>}
                <TableCell>Query</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>Confidence</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>Status</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>Timestamp</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {queries.map((q) => (
                <TableRow key={q.id} hover>
                  {isManager && (
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {q.username || q.user_id.slice(0, 8) + "..."}
                    </TableCell>
                  )}
                  <TableCell sx={{ maxWidth: 400, wordBreak: "break-word" }}>
                    {q.query}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {q.confidence != null ? `${(q.confidence * 100).toFixed(1)}%` : "—"}
                  </TableCell>
                  <TableCell>
                    {q.is_gap ? (
                      <Chip
                        label={q.gap_reason || "Gap"}
                        size="small"
                        color="error"
                        variant="outlined"
                      />
                    ) : (
                      <Chip
                        label="OK"
                        size="small"
                        color="success"
                        variant="outlined"
                      />
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {q.timestamp ? new Date(q.timestamp).toLocaleString() : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={totalQueries}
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
