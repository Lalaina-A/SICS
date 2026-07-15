import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Paper,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import { useState, useEffect } from "react";
import SecurityIcon from "@mui/icons-material/Security";
import api from "../api/client";
import {
  SicsPageContainer,
  SicsSectionHeader,
  SicsStatusChip,
  SicsLoadingState,
  SicsEmptyState,
} from "../components/sics";

interface AuditLog {
  id: number;
  user_id: number;
  action: string;
  resource_type: string;
  resource_id: string;
  details: unknown;
  ip_address: string;
  status: string;
  created_at: string;
}

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [actionInput, setActionInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [days, setDays] = useState(30);

  const [debouncedAction, setDebouncedAction] = useState("");
  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedAction(actionInput.trim()),
      500,
    );
    return () => clearTimeout(timer);
  }, [actionInput]);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    fetchLogs(days, debouncedAction, statusFilter);
  }, [days, debouncedAction, statusFilter]);

  const fetchLogs = async (
    selectedDays: number,
    action: string,
    status: string,
  ) => {
    setLoading(true);
    setError(false);
    setPage(0);
    try {
      const params: Record<string, string | number> = {
        limit: 100,
        days: selectedDays,
      };
      if (action) params.action = action;
      if (status) params.status = status;
      const response = await api.get("/admin/audit/logs", { params });
      setLogs(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to fetch audit logs:", err);
      setError(true);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const paginatedLogs = logs.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <SicsPageContainer maxWidth="xl">
      <SicsSectionHeader
        title="Audit Logs"
        subtitle="Cross-service activity and security audit trail"
        icon={<SecurityIcon />}
      />

      <Paper
        sx={{
          p: 2,
          display: "flex",
          gap: 2,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <TextField
          label="Action"
          size="small"
          value={actionInput}
          onChange={(e) => setActionInput(e.target.value)}
          placeholder="e.g. LOGIN"
          sx={{ minWidth: 180 }}
        />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            label="Status"
            onChange={(e: SelectChangeEvent) => setStatusFilter(e.target.value)}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="success">Success</MenuItem>
            <MenuItem value="failed">Failed</MenuItem>
          </Select>
        </FormControl>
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
        {!loading && (
          <Typography variant="body2" color="text.secondary" sx={{ ml: "auto" }}>
            {logs.length} result{logs.length !== 1 ? "s" : ""}
          </Typography>
        )}
      </Paper>

      {loading ? (
        <SicsLoadingState />
      ) : error ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography color="error">
            Failed to load audit logs. Please try again later.
          </Typography>
        </Paper>
      ) : logs.length === 0 ? (
        <SicsEmptyState
          icon={<SecurityIcon />}
          title="No audit logs found"
          description="Try adjusting the filters or selecting a longer time period."
        />
      ) : (
        <Paper sx={{ overflow: "hidden" }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Action</TableCell>
                  <TableCell>Resource Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>IP Address</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>Timestamp</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedLogs.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell
                      sx={{
                        fontFamily: "monospace",
                        fontSize: "0.8rem",
                        fontWeight: 500,
                      }}
                    >
                      {log.action}
                    </TableCell>
                    <TableCell>{log.resource_type ?? "\u2014"}</TableCell>
                    <TableCell>
                      <SicsStatusChip
                        variant={
                          log.status === "success" ? "success" : "error"
                        }
                        label={log.status}
                      />
                    </TableCell>
                    <TableCell
                      sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}
                    >
                      {log.ip_address ?? "\u2014"}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {new Date(log.created_at).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            rowsPerPageOptions={[10, 25, 50]}
            component="div"
            count={logs.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        </Paper>
      )}
    </SicsPageContainer>
  );
}
