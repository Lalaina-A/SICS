import {
  Box,
  Typography,
  Grid,
  Paper,
  Divider,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  Skeleton,
} from "@mui/material";
import InsightsIcon from "@mui/icons-material/Insights";
import ArticleIcon from "@mui/icons-material/Article";
import PeopleIcon from "@mui/icons-material/People";
import SpeedIcon from "@mui/icons-material/Speed";
import SecurityIcon from "@mui/icons-material/Security";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import WarningIcon from "@mui/icons-material/Warning";
import { useState, useEffect } from "react";
import api from "../api/client";
import {
  SicsPageContainer,
  SicsSectionHeader,
  SicsStatusChip,
  SicsLoadingState,
} from "../components/sics";
import {
  SEVERITY_COLORS,
  getHealthColor,
} from "../theme/colors";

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

const severityChips = [
  { label: "Critical", key: "critical" as const, ...SEVERITY_COLORS.critical },
  { label: "High", key: "high" as const, ...SEVERITY_COLORS.high },
  { label: "Medium", key: "medium" as const, ...SEVERITY_COLORS.medium },
  { label: "Low", key: "low" as const, ...SEVERITY_COLORS.low },
];

function StatCard({
  title,
  value,
  icon,
  color,
  subtitle,
  loading,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
  loading?: boolean;
}) {
  return (
    <Paper
      sx={{
        p: 0,
        overflow: "hidden",
        position: "relative",
        height: "100%",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          backgroundColor: color,
        }}
      />
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <Box>
            <Typography
              variant="body2"
              sx={{ color: "text.secondary", fontWeight: 500, mb: 0.5, fontSize: "0.8125rem" }}
            >
              {title}
            </Typography>
            {loading ? (
              <Skeleton variant="text" width={80} height={40} />
            ) : (
              <Typography variant="h4" fontWeight={800} sx={{ color: "text.primary", lineHeight: 1.2 }}>
                {value}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="caption" sx={{ color: "text.secondary", mt: 0.5, display: "block" }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          <Avatar
            sx={{
              bgcolor: `${color}10`,
              color,
              width: 44,
              height: 44,
              "& > svg": { fontSize: 22 },
            }}
          >
            {icon}
          </Avatar>
        </Box>
      </Box>
    </Paper>
  );
}

export default function AdminDashboard() {
  const [tabValue, setTabValue] = useState(0);

  const [overview, setOverview] = useState<any>(null);
  const [serviceHealth, setServiceHealth] = useState<
    Record<string, ServiceHealth>
  >({});
  const [loadingOverview, setLoadingOverview] = useState(true);

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(0);
  const [auditRowsPerPage, setAuditRowsPerPage] = useState(10);
  const [gapAnalysis, setGapAnalysis] = useState<GapAnalysis | null>(null);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [loadingTab, setLoadingTab] = useState(false);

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

  useEffect(() => {
    const fetchTabData = async () => {
      setLoadingTab(true);
      try {
        if (tabValue === 0) {
          const res = await api.get("/admin/audit/logs", {
            params: { limit: auditRowsPerPage, skip: auditPage * auditRowsPerPage, days: 30 },
          });
          setAuditLogs(res.data?.logs || []);
          setAuditTotal(res.data?.total ?? 0);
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
  }, [tabValue, auditPage, auditRowsPerPage]);

  const totalGaps =
    (overview?.today?.gaps_detected ?? 0);
  const healthyCount = Object.values(serviceHealth).filter(
    (s: any) => s.status === "healthy"
  ).length;
  const totalServices = Object.keys(serviceHealth).length;

  const services = Object.entries(serviceHealth) as [string, ServiceHealth][];

  return (
    <SicsPageContainer>
      <SicsSectionHeader
        title="Dashboard"
      />

      {/* Stat cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Today's Logs"
            value={loadingOverview ? "\u2014" : String(overview?.today?.logs_count ?? "0")}
            icon={<ArticleIcon />}
            color="#6366f1"
            loading={loadingOverview}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Knowledge Gaps"
            value={loadingOverview ? "\u2014" : String(totalGaps)}
            icon={<InsightsIcon />}
            color={totalGaps > 0 ? "#dc2626" : "#16a34a"}
            subtitle={totalGaps > 0 ? "Require attention" : "All clear"}
            loading={loadingOverview}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Users"
            value={
              loadingOverview
                ? "\u2014"
                : String(overview?.system_status?.active_users ?? "0")
            }
            icon={<PeopleIcon />}
            color="#3b82f6"
            loading={loadingOverview}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Avg Response"
            value={
              loadingOverview
                ? "\u2014"
                : `${(overview?.system_status?.avg_response_time || 0).toFixed(2)}s`
            }
            icon={<SpeedIcon />}
            color="#10b981"
            loading={loadingOverview}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        {/* Main panel */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ overflow: "hidden" }}>
            <Tabs
              value={tabValue}
              onChange={(_, v) => setTabValue(v)}
              sx={{
                px: 3,
                pt: 1,
                borderBottom: 1,
                borderColor: "divider",
                "& .MuiTab-root": { minHeight: 48 },
              }}
            >
              <Tab icon={<ArticleIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Audit Logs" />
              <Tab icon={<InsightsIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Gap Analysis" />
              <Tab icon={<TrendingUpIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Performance" />
            </Tabs>

            <Box sx={{ minHeight: 380, overflow: "auto", p: 3 }}>
              {loadingTab ? (
                <SicsLoadingState />
              ) : tabValue === 0 ? (
                auditLogs.length > 0 ? (
                  <Box>
                    <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Action</TableCell>
                          <TableCell>Resource</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell align="right">Timestamp</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {auditLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell>
                              <Typography variant="body2" fontWeight={500}>
                                {log.action}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={log.resource_type}
                                size="small"
                                variant="outlined"
                                sx={{ height: 22, fontSize: "0.7rem" }}
                              />
                            </TableCell>
                            <TableCell>
                              <SicsStatusChip
                                variant={log.status === "success" ? "success" : "error"}
                                label={log.status}
                              />
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="caption" color="text.secondary">
                                {new Date(log.created_at).toLocaleString()}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <TablePagination
                    rowsPerPageOptions={[5, 10, 25]}
                    component="div"
                    count={auditTotal}
                    rowsPerPage={auditRowsPerPage}
                    page={auditPage}
                    onPageChange={(_, newPage) => setAuditPage(newPage)}
                    onRowsPerPageChange={(e) => {
                      setAuditRowsPerPage(parseInt(e.target.value, 10));
                      setAuditPage(0);
                    }}
                  />
                  </Box>
                ) : (
                  <EmptyState
                    icon={<ArticleIcon />}
                    title="No audit logs yet"
                    description="Activity will appear here as users interact with the system."
                  />
                )
              ) : tabValue === 1 ? (
                gapAnalysis ? (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    {/* Severity breakdown */}
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ fontSize: "0.8125rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "text.secondary" }}>
                        By Severity
                      </Typography>
                      <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
                        {severityChips.map(({ label, key, color, bg }) => {
                          const count = gapAnalysis.by_severity[key] ?? 0;
                          return (
                            <Paper
                              key={key}
                              variant="outlined"
                              sx={{
                                px: 2.5,
                                py: 1.5,
                                display: "flex",
                                alignItems: "center",
                                gap: 1.5,
                                minWidth: 120,
                              }}
                            >
                              <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: color }} />
                              <Box>
                                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                                  {label}
                                </Typography>
                                <Typography variant="h6" fontWeight={700}>
                                  {count}
                                </Typography>
                              </Box>
                            </Paper>
                          );
                        })}
                      </Box>
                    </Box>

                    {/* Category breakdown */}
                    {Object.keys(gapAnalysis.by_category).length > 0 && (
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ fontSize: "0.8125rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "text.secondary" }}>
                          By Category
                        </Typography>
                        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                          {Object.entries(gapAnalysis.by_category).map(
                            ([cat, count]) => (
                              <Chip
                                key={cat}
                                label={`${cat.replace(/_/g, " ")} (${count})`}
                                size="small"
                                variant="outlined"
                                sx={{ textTransform: "capitalize" }}
                              />
                            )
                          )}
                        </Box>
                      </Box>
                    )}

                    {/* Critical gaps */}
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ fontSize: "0.8125rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "text.secondary" }}>
                        Critical Gaps
                      </Typography>
                      {gapAnalysis.critical_gaps.length === 0 ? (
                        <Box sx={{ py: 3, textAlign: "center" }}>
                          <CheckCircleIcon sx={{ fontSize: 32, color: "success.main", mb: 1 }} />
                          <Typography variant="body2" color="text.secondary">
                            No critical gaps detected.
                          </Typography>
                        </Box>
                      ) : (
                        <TableContainer>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Category</TableCell>
                                <TableCell>Description</TableCell>
                                <TableCell align="right">Detected</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {gapAnalysis.critical_gaps.map((gap) => (
                                <TableRow key={gap.id}>
                                  <TableCell>
                                    <Chip
                                      label={gap.category.replace(/_/g, " ")}
                                      size="small"
                                      sx={{ bgcolor: SEVERITY_COLORS.critical.bg, color: SEVERITY_COLORS.critical.color, fontWeight: 600, textTransform: "capitalize" }}
                                    />
                                  </TableCell>
                                  <TableCell>{gap.description}</TableCell>
                                  <TableCell align="right">
                                    <Typography variant="caption" color="text.secondary">
                                      {new Date(gap.detected_at).toLocaleString()}
                                    </Typography>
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
                  <EmptyState
                    icon={<InsightsIcon />}
                    title="No gap data"
                    description="Gap analysis will appear once queries are processed."
                  />
                )
              ) : performance ? (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  {/* Performance metric cards */}
                  <Grid container spacing={2}>
                    {[
                      { label: "Response Time", value: `${performance.averages.response_time.toFixed(2)}s`, color: "#6366f1", icon: <SpeedIcon /> },
                      { label: "Queries/Snapshot", value: performance.averages.queries_per_snapshot.toFixed(1), color: "#3b82f6", icon: <InsightsIcon /> },
                      { label: "CPU Usage", value: `${performance.averages.cpu_usage.toFixed(1)}%`, color: "#f59e0b", icon: <TrendingUpIcon /> },
                      { label: "Memory Usage", value: `${performance.averages.memory_usage.toFixed(1)}%`, color: "#10b981", icon: <TrendingUpIcon /> },
                    ].map((card) => (
                      <Grid item xs={6} sm={3} key={card.label}>
                        <Paper variant="outlined" sx={{ p: 2, textAlign: "center" }}>
                          <Avatar
                            sx={{
                              bgcolor: `${card.color}10`,
                              color: card.color,
                              width: 36,
                              height: 36,
                              mx: "auto",
                              mb: 1,
                              "& > svg": { fontSize: 18 },
                            }}
                          >
                            {card.icon}
                          </Avatar>
                          <Typography variant="h5" fontWeight={800} sx={{ color: card.color }}>
                            {card.value}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {card.label}
                          </Typography>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>

                  {/* Trend table */}
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ fontSize: "0.8125rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "text.secondary" }}>
                      Recent Trend
                    </Typography>
                    {performance.trend.length === 0 ? (
                      <Typography variant="body2" color="text.secondary">
                        No trend data available.
                      </Typography>
                    ) : (
                      <TableContainer>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Timestamp</TableCell>
                              <TableCell align="right">Response Time</TableCell>
                              <TableCell align="right">Active Users</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {performance.trend.slice(-10).map((entry, idx) => (
                              <TableRow key={idx}>
                                <TableCell>
                                  <Typography variant="body2">
                                    {new Date(entry.timestamp).toLocaleString()}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Typography variant="body2" fontWeight={500}>
                                    {entry.response_time.toFixed(3)}s
                                  </Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Typography variant="body2" fontWeight={500}>
                                    {entry.active_users}
                                  </Typography>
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
                <EmptyState
                  icon={<TrendingUpIcon />}
                  title="No performance data"
                  description="Performance metrics will appear after system activity."
                />
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Right sidebar — Service Health */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ overflow: "hidden", height: "100%" }}>
            <Box
              sx={{
                p: 2.5,
                borderBottom: 1,
                borderColor: "divider",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <SecurityIcon sx={{ fontSize: 20, color: "text.secondary" }} />
                <Typography variant="subtitle1" fontWeight={700}>
                  Service Health
                </Typography>
              </Box>
              {totalServices > 0 && (
                <Chip
                  label={`${healthyCount}/${totalServices}`}
                  size="small"
                  sx={{
                    bgcolor: healthyCount === totalServices ? "rgba(22, 163, 74, 0.08)" : "rgba(217, 119, 6, 0.08)",
                    color: healthyCount === totalServices ? "success.main" : "warning.main",
                    fontWeight: 600,
                    height: 24,
                  }}
                />
              )}
            </Box>

            {loadingOverview ? (
              <Box sx={{ p: 3 }}>
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} variant="rectangular" height={64} sx={{ mb: 1, borderRadius: 1 }} />
                ))}
              </Box>
            ) : services.length > 0 ? (
              <List disablePadding>
                {services.map(([service, health], idx, arr) => {
                  const statusColor = getHealthColor(health.status);
                  const isHealthy = health.status === "healthy";
                  return (
                    <Box key={service}>
                      <ListItem sx={{ py: 2, px: 2.5 }}>
                        <ListItemAvatar>
                          <Avatar
                            sx={{
                              bgcolor: "transparent",
                              border: `2px solid ${statusColor}`,
                              width: 36,
                              height: 36,
                            }}
                          >
                            {isHealthy ? (
                              <CheckCircleIcon sx={{ fontSize: 16, color: statusColor }} />
                            ) : health.status === "unhealthy" ? (
                              <ErrorIcon sx={{ fontSize: 16, color: statusColor }} />
                            ) : (
                              <WarningIcon sx={{ fontSize: 16, color: statusColor }} />
                            )}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Typography variant="body2" fontWeight={600} sx={{ textTransform: "capitalize" }}>
                              {service.replace(/_/g, " ")}
                            </Typography>
                          }
                          secondary={
                            health.response_time
                              ? `${health.response_time.toFixed(2)}s response`
                              : "No response data"
                          }
                          secondaryTypographyProps={{ variant: "caption" }}
                        />
                        <Chip
                          label={health.status}
                          size="small"
                          sx={{
                            bgcolor: `${statusColor}10`,
                            color: statusColor,
                            fontWeight: 600,
                            fontSize: "0.6875rem",
                            height: 22,
                            textTransform: "uppercase",
                          }}
                        />
                      </ListItem>
                      {idx < arr.length - 1 && <Divider variant="inset" component="li" />}
                    </Box>
                  );
                })}
              </List>
            ) : (
              <Box sx={{ p: 4, textAlign: "center" }}>
                <SecurityIcon sx={{ fontSize: 32, color: "text.secondary", opacity: 0.3, mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  No service health data available.
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </SicsPageContainer>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        py: 6,
        textAlign: "center",
      }}
    >
      <Avatar
        sx={{
          bgcolor: "action.hover",
          width: 56,
          height: 56,
          mb: 2,
          "& > svg": { fontSize: 24, color: "text.secondary" },
        }}
      >
        {icon}
      </Avatar>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 320 }}>
        {description}
      </Typography>
    </Box>
  );
}
