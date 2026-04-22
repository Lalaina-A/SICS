import {
  Box,
  Typography,
  Grid,
  Paper,
  Card,
  CardContent,
  Divider,
  useTheme,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  CircularProgress,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from "@mui/material";
import ChatIcon from "@mui/icons-material/Chat";
import InsightsIcon from "@mui/icons-material/Insights";
import ArticleIcon from "@mui/icons-material/Article";
import SettingsIcon from "@mui/icons-material/Settings";
import { useState, useEffect } from "react";
import api from "../api/client";

interface AuditLog {
  id: number;
  user_id: number;
  action: string;
  resource_type: string;
  status: string;
  created_at: string;
}

interface ServiceHealth {
  status: string;
  response_time?: number;
}

interface GapAnalysis {
  period_days: number;
  by_severity: { critical: number; high: number; medium: number; low?: number };
  by_category: Record<string, number>;
  by_priority: Record<string, number>;
  critical_gaps: {
    id: any;
    category: string;
    description: string;
    detected_at: string;
  }[];
}

interface PerformanceData {
  period_hours: number;
  averages: {
    response_time: number;
    queries_per_snapshot: number;
    cpu_usage: number;
    memory_usage: number;
  };
  trend: {
    timestamp: string;
    response_time: number;
    queries: number;
    active_users: number;
    documents: number;
    system: any;
  }[];
}

export default function AdminDashboard() {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);

  // Always-visible data (overview stats + service health)
  const [overview, setOverview] = useState<any>(null);
  const [serviceHealth, setServiceHealth] = useState<
    Record<string, ServiceHealth>
  >({});
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Per-tab data
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysis | null>(null);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [loadingTab, setLoadingTab] = useState(false);

  // Fetch overview stats + service health once on mount
  useEffect(() => {
    const fetchOverview = async () => {
      try {
        setLoadingOverview(true);
        const [healthRes, overviewRes] = await Promise.all([
          api.get("/admin/health/services"),
          api.get("/admin/dashboard/overview"),
        ]);
        setServiceHealth(healthRes.data?.services || {});
        setOverview(overviewRes.data || {});
      } catch (error) {
        console.error("Failed to fetch overview data:", error);
      } finally {
        setLoadingOverview(false);
      }
    };
    fetchOverview();
  }, []);

  // Lazily fetch per-tab data whenever the active tab changes
  useEffect(() => {
    const fetchTabData = async () => {
      setLoadingTab(true);
      try {
        if (tabValue === 0) {
          const res = await api.get("/admin/audit/logs?limit=10");
          setAuditLogs(res.data || []);
        } else if (tabValue === 1) {
          const res = await api.get("/admin/dashboard/gap-analysis?days=30");
          setGapAnalysis(res.data || null);
        } else if (tabValue === 2) {
          const res = await api.get("/admin/dashboard/performance?hours=24");
          setPerformance(res.data || null);
        }
      } catch (error) {
        console.error("Failed to fetch tab data:", error);
      } finally {
        setLoadingTab(false);
      }
    };
    fetchTabData();
  }, [tabValue]);

  const getHealthColor = (status: string) => {
    const colors: Record<string, string> = {
      healthy: "#2e7d32",
      unhealthy: "#c62828",
      unreachable: "#f57c00",
    };
    return colors[status] || "#666";
  };

  const stats = [
    {
      title: "Today's Logs",
      value: overview?.today?.logs_count || "0",
      icon: <ArticleIcon />,
      color: "#4caf50",
    },
    {
      title: "Gaps Detected",
      value: overview?.today?.gaps_detected || "0",
      icon: <InsightsIcon />,
      color: "#f44336",
    },
    {
      title: "Active Users",
      value: overview?.system_status?.active_users || "0",
      icon: <ChatIcon />,
      color: "#2196f3",
    },
    {
      title: "Avg Response",
      value: `${(overview?.system_status?.avg_response_time || 0).toFixed(2)}ms`,
      icon: <SettingsIcon />,
      color: "#ff9800",
    },
  ];

  const severityChips = [
    {
      label: "Critical",
      key: "critical" as const,
      color: "#c62828",
      bg: "rgba(198,40,40,0.1)",
    },
    {
      label: "High",
      key: "high" as const,
      color: "#e65100",
      bg: "rgba(230,81,0,0.1)",
    },
    {
      label: "Medium",
      key: "medium" as const,
      color: "#f57c00",
      bg: "rgba(245,124,0,0.1)",
    },
    {
      label: "Low",
      key: "low" as const,
      color: "#2e7d32",
      bg: "rgba(46,125,50,0.1)",
    },
  ];

  const perfCards = performance
    ? [
        {
          label: "Avg Response Time",
          value: `${performance.averages.response_time.toFixed(2)}s`,
          color: "#2196f3",
        },
        {
          label: "Queries / Snapshot",
          value: performance.averages.queries_per_snapshot.toFixed(1),
          color: "#4caf50",
        },
        {
          label: "CPU Usage",
          value: `${performance.averages.cpu_usage.toFixed(1)}%`,
          color: "#f44336",
        },
        {
          label: "Memory Usage",
          value: `${performance.averages.memory_usage.toFixed(1)}%`,
          color: "#ff9800",
        },
      ]
    : [];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3, p: 2 }}>
      <Box sx={{ mb: 1 }}>
        <Typography variant="h4" fontWeight="700">
          Admin Dashboard
        </Typography>
        <Typography variant="body2" color="textSecondary">
          System administration and activity overview
        </Typography>
      </Box>

      {/* ── Stat cards ── */}
      <Grid container spacing={3}>
        {stats.map((stat) => (
          <Grid item xs={12} sm={6} md={3} key={stat.title}>
            <Card
              sx={{
                borderRadius: "16px",
                boxShadow:
                  theme.palette.mode === "dark"
                    ? "0 4px 20px rgba(0,0,0,0.4)"
                    : "0 4px 20px rgba(0,0,0,0.05)",
                border: `1px solid ${theme.palette.divider}`,
              }}
            >
              <CardContent
                sx={{ display: "flex", alignItems: "center", gap: 2 }}
              >
                <Avatar
                  sx={{
                    bgcolor: `${stat.color}20`,
                    color: stat.color,
                    width: 56,
                    height: 56,
                  }}
                >
                  {stat.icon}
                </Avatar>
                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    fontWeight="600"
                  >
                    {stat.title}
                  </Typography>
                  <Typography variant="h5" fontWeight="800">
                    {loadingOverview ? (
                      <CircularProgress size={20} />
                    ) : (
                      stat.value
                    )}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        {/* ── Tabs panel ── */}
        <Grid item xs={12} md={8}>
          <Paper
            sx={{ p: 3, borderRadius: "16px", height: "100%", minHeight: 400 }}
          >
            <Tabs
              value={tabValue}
              onChange={(_, v) => setTabValue(v)}
              sx={{ mb: 3 }}
            >
              <Tab label="Audit Logs" />
              <Tab label="Gap Analysis" />
              <Tab label="Performance" />
            </Tabs>

            <Box sx={{ minHeight: 300, overflow: "auto" }}>
              {loadingTab ? (
                <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                  <CircularProgress />
                </Box>
              ) : tabValue === 0 ? (
                /* ── Tab 0: Audit Logs ── */
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow
                        sx={{ backgroundColor: theme.palette.action.hover }}
                      >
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
                                display: "inline-block",
                                px: 1,
                                py: 0.5,
                                borderRadius: 1,
                                backgroundColor:
                                  log.status === "success"
                                    ? "rgba(46,125,50,0.1)"
                                    : "rgba(198,40,40,0.1)",
                                color:
                                  log.status === "success"
                                    ? "#2e7d32"
                                    : "#c62828",
                                fontSize: "0.85rem",
                              }}
                            >
                              {log.status}
                            </Box>
                          </TableCell>
                          <TableCell>
                            {new Date(log.created_at).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                      {auditLogs.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} align="center">
                            No logs found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : tabValue === 1 ? (
                /* ── Tab 1: Gap Analysis ── */
                gapAnalysis ? (
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 3 }}
                  >
                    {/* Severity chips */}
                    <Box>
                      <Typography
                        variant="subtitle2"
                        fontWeight="700"
                        gutterBottom
                      >
                        By Severity
                      </Typography>
                      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                        {severityChips.map(({ label, key, color, bg }) => (
                          <Box
                            key={key}
                            sx={{
                              px: 2,
                              py: 0.75,
                              borderRadius: 2,
                              backgroundColor: bg,
                              color,
                              fontWeight: 700,
                              fontSize: "0.85rem",
                              display: "flex",
                              alignItems: "center",
                              gap: 0.75,
                            }}
                          >
                            <span>{label}:</span>
                            <span>{gapAnalysis.by_severity[key] ?? 0}</span>
                          </Box>
                        ))}
                      </Box>
                    </Box>

                    {/* By-category chips */}
                    <Box>
                      <Typography
                        variant="subtitle2"
                        fontWeight="700"
                        gutterBottom
                      >
                        By Category
                      </Typography>
                      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                        {Object.entries(gapAnalysis.by_category).map(
                          ([cat, count]) => (
                            <Chip
                              key={cat}
                              label={`${cat.replace(/_/g, " ")}: ${count}`}
                              size="small"
                              variant="outlined"
                              sx={{ textTransform: "capitalize" }}
                            />
                          ),
                        )}
                        {Object.keys(gapAnalysis.by_category).length === 0 && (
                          <Typography variant="body2" color="text.secondary">
                            No category data.
                          </Typography>
                        )}
                      </Box>
                    </Box>

                    {/* Critical gaps table */}
                    <Box>
                      <Typography
                        variant="subtitle2"
                        fontWeight="700"
                        gutterBottom
                      >
                        Critical Gaps
                      </Typography>
                      {gapAnalysis.critical_gaps.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">
                          No critical gaps detected.
                        </Typography>
                      ) : (
                        <TableContainer>
                          <Table size="small">
                            <TableHead>
                              <TableRow
                                sx={{
                                  backgroundColor: theme.palette.action.hover,
                                }}
                              >
                                <TableCell>Category</TableCell>
                                <TableCell>Description</TableCell>
                                <TableCell>Detected At</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {gapAnalysis.critical_gaps.map((gap) => (
                                <TableRow key={gap.id}>
                                  <TableCell
                                    sx={{ textTransform: "capitalize" }}
                                  >
                                    {gap.category.replace(/_/g, " ")}
                                  </TableCell>
                                  <TableCell>{gap.description}</TableCell>
                                  <TableCell>
                                    {new Date(gap.detected_at).toLocaleString()}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      )}
                    </Box>
                  </Box>
                ) : (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ p: 2 }}
                  >
                    No gap analysis data available.
                  </Typography>
                )
              ) : /* ── Tab 2: Performance ── */
              performance ? (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {/* Averages cards */}
                  <Grid container spacing={2}>
                    {perfCards.map((card) => (
                      <Grid item xs={6} sm={3} key={card.label}>
                        <Box
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            border: `1px solid ${theme.palette.divider}`,
                            textAlign: "center",
                          }}
                        >
                          <Typography
                            variant="h6"
                            fontWeight="800"
                            sx={{ color: card.color }}
                          >
                            {card.value}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {card.label}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>

                  {/* Trend table */}
                  <Box>
                    <Typography
                      variant="subtitle2"
                      fontWeight="700"
                      gutterBottom
                    >
                      Recent Trend (last{" "}
                      {Math.min(10, performance.trend.length)} entries)
                    </Typography>
                    {performance.trend.length === 0 ? (
                      <Typography variant="body2" color="text.secondary">
                        No trend data available.
                      </Typography>
                    ) : (
                      <TableContainer>
                        <Table size="small">
                          <TableHead>
                            <TableRow
                              sx={{
                                backgroundColor: theme.palette.action.hover,
                              }}
                            >
                              <TableCell>Timestamp</TableCell>
                              <TableCell>Response Time</TableCell>
                              <TableCell>Active Users</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {performance.trend.slice(-10).map((entry, idx) => (
                              <TableRow key={idx}>
                                <TableCell>
                                  {new Date(entry.timestamp).toLocaleString()}
                                </TableCell>
                                <TableCell>
                                  {entry.response_time.toFixed(3)}s
                                </TableCell>
                                <TableCell>{entry.active_users}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>
                </Box>
              ) : (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ p: 2 }}
                >
                  No performance data available.
                </Typography>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* ── Service Health panel ── */}
        <Grid item xs={12} md={4}>
          <Paper
            sx={{
              p: 0,
              borderRadius: "16px",
              overflow: "hidden",
              height: "100%",
            }}
          >
            <Box
              sx={{
                p: 2.5,
                borderBottom: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Typography variant="h6" fontWeight="700">
                Service Health
              </Typography>
            </Box>
            <List disablePadding>
              {loadingOverview ? (
                <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <>
                  {(
                    Object.entries(serviceHealth) as [string, ServiceHealth][]
                  ).map(([service, health], idx, arr) => (
                    <Box key={service}>
                      <ListItem sx={{ py: 2 }}>
                        <ListItemAvatar>
                          <Avatar
                            sx={{
                              bgcolor: "transparent",
                              border: `2px solid ${getHealthColor(health.status)}`,
                              width: 32,
                              height: 32,
                            }}
                          >
                            <Box
                              sx={{
                                width: 12,
                                height: 12,
                                borderRadius: "50%",
                                bgcolor: getHealthColor(health.status),
                              }}
                            />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={service}
                          secondary={
                            health.response_time
                              ? `${health.response_time.toFixed(2)}s`
                              : "unknown"
                          }
                          primaryTypographyProps={{
                            variant: "body2",
                            fontWeight: 600,
                          }}
                          secondaryTypographyProps={{ variant: "caption" }}
                        />
                        <Typography
                          variant="caption"
                          fontWeight="bold"
                          sx={{ color: getHealthColor(health.status) }}
                        >
                          {health.status.toUpperCase()}
                        </Typography>
                      </ListItem>
                      {idx < arr.length - 1 && <Divider />}
                    </Box>
                  ))}
                  {Object.keys(serviceHealth).length === 0 && (
                    <Typography
                      variant="body2"
                      sx={{
                        p: 3,
                        textAlign: "center",
                        color: "text.secondary",
                      }}
                    >
                      No service health data available.
                    </Typography>
                  )}
                </>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
