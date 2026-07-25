import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Grid,
  Paper,
  Avatar,
  Skeleton,
  Chip,
  Stack,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import ChatIcon from "@mui/icons-material/Chat";
import ForumIcon from "@mui/icons-material/Forum";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import PeopleIcon from "@mui/icons-material/People";
import HistoryIcon from "@mui/icons-material/History";
import InsightsIcon from "@mui/icons-material/Insights";
import FeedbackIcon from "@mui/icons-material/Feedback";
import ShieldIcon from "@mui/icons-material/Shield";
import SecurityIcon from "@mui/icons-material/Security";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { SicsPageContainer } from "../components/sics";
import { useAuthStore } from "../store/authStore";
import api from "../api/client";
import {
  CLEARANCE_COLORS,
  CLEARANCE_BG,
  CLEARANCE_LABELS,
} from "../theme/colors";

interface DashboardStats {
  documents: number | null;
  channels: number | null;
  onlineUsers: number | null;
}

function StatCard({
  title,
  value,
  icon,
  color,
  loading,
}: {
  title: string;
  value: number | null;
  icon: React.ReactNode;
  color: string;
  loading: boolean;
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 0,
        overflow: "hidden",
        height: "100%",
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        position: "relative",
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
      <Box sx={{ p: 2.5 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
          }}
        >
          <Box>
            <Typography
              variant="body2"
              color="text.secondary"
              fontWeight={600}
              fontSize="0.8125rem"
            >
              {title}
            </Typography>
            {loading ? (
              <Skeleton variant="text" width={60} height={36} sx={{ mt: 0.25 }} />
            ) : (
              <Typography variant="h4" fontWeight={800} sx={{ lineHeight: 1.2, mt: 0.25 }}>
                {value ?? "—"}
              </Typography>
            )}
          </Box>
          <Avatar
            sx={{
              bgcolor: `${color}12`,
              color,
              width: 42,
              height: 42,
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

function ActionCard({
  title,
  description,
  icon,
  color,
  path,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  path: string;
}) {
  const nav = useNavigate();
  return (
    <Paper
      elevation={0}
      onClick={() => nav(path)}
      sx={{
        p: 2,
        display: "flex",
        alignItems: "center",
        gap: 2,
        cursor: "pointer",
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        "&:hover": {
          borderColor: color,
          bgcolor: `${color}06`,
          transform: "translateY(-1px)",
          boxShadow: (theme) =>
            theme.palette.mode === "dark"
              ? `0 4px 12px ${color}15`
              : `0 4px 12px ${color}20`,
        },
      }}
    >
      <Avatar
        sx={{
          bgcolor: `${color}12`,
          color,
          width: 40,
          height: 40,
          "& > svg": { fontSize: 20 },
          flexShrink: 0,
        }}
      >
        {icon}
      </Avatar>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="body2" fontWeight={700} noWrap>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap>
          {description}
        </Typography>
      </Box>
      <ArrowForwardIcon
        sx={{ fontSize: 16, color: "text.disabled", flexShrink: 0 }}
      />
    </Paper>
  );
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState<DashboardStats>({
    documents: null,
    channels: null,
    onlineUsers: null,
  });
  const [loading, setLoading] = useState(true);

  const displayName =
    user?.employee_profile?.display_name ||
    user?.employee_profile?.first_name ||
    user?.username ||
    "User";

  const jobTitle = user?.employee_profile?.job_title;
  const department = user?.employee_profile?.department;

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      const results = await Promise.allSettled([
        api.get("/rag/documents/"),
        api.get("/social/chat/channels"),
        api.get("/social/chat/online"),
      ]);

      const docs = results[0].status === "fulfilled" ? results[0].value : null;
      const ch = results[1].status === "fulfilled" ? results[1].value : null;
      const online = results[2].status === "fulfilled" ? results[2].value : null;

      const docList = docs?.data;
      const docCount = Array.isArray(docList)
        ? docList.length
        : docList?.documents
          ? docList.documents.length
          : docList?.total ?? null;

      const channelList = ch?.data;
      const channelCount = Array.isArray(channelList)
        ? channelList.length
        : channelList?.channels
          ? channelList.channels.length
          : null;

      const onlineList = online?.data;
      const onlineCount = Array.isArray(onlineList)
        ? onlineList.length
        : onlineList?.online_users
          ? onlineList.online_users.length
          : null;

      setStats({
        documents: docCount,
        channels: channelCount,
        onlineUsers: onlineCount,
      });
      setLoading(false);
    };

    fetchStats();
  }, []);

  const clearanceLevel = user?.clearance_level ?? 1;

  const quickActions = [
    {
      title: "Ask Assistant",
      description: "Query your documents with AI",
      icon: <SmartToyIcon />,
      color: "#6366f1",
      path: "/rag",
    },
    {
      title: "Team Chat",
      description: "Direct messages with colleagues",
      icon: <ChatIcon />,
      color: "#3b82f6",
      path: "/chat",
    },
    {
      title: "Channels",
      description: "Team discussion channels",
      icon: <ForumIcon />,
      color: "#8b5cf6",
      path: "/channels",
    },
    {
      title: "My Documents",
      description: "Upload and manage files",
      icon: <FolderOpenIcon />,
      color: "#14b8a6",
      path: "/manage-documents",
    },
    {
      title: "Query History",
      description: "Review past AI interactions",
      icon: <HistoryIcon />,
      color: "#f59e0b",
      path: "/query-history",
    },
    {
      title: "Knowledge Gaps",
      description: "See what the system is missing",
      icon: <InsightsIcon />,
      color: "#ef4444",
      path: "/gaps",
    },
    {
      title: "Directory",
      description: "Find team members",
      icon: <PeopleIcon />,
      color: "#10b981",
      path: "/directory",
    },
    {
      title: "Submit Feedback",
      description: "Report issues or suggest improvements",
      icon: <FeedbackIcon />,
      color: "#ec4899",
      path: "/feedback/submit",
    },
  ];

  return (
    <SicsPageContainer paddingY={4}>
      {/* ── Welcome Banner ─────────────────────────────────────────────────── */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 4 },
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          background: (theme) =>
            theme.palette.mode === "dark"
              ? "linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(20,184,166,0.06) 100%)"
              : "linear-gradient(135deg, rgba(99,102,241,0.04) 0%, rgba(20,184,166,0.03) 100%)",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: { xs: "flex-start", md: "center" },
            justifyContent: "space-between",
            flexDirection: { xs: "column", md: "row" },
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="h4" fontWeight={800} gutterBottom sx={{ lineHeight: 1.2 }}>
              Welcome back, {displayName}
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {jobTitle
                ? `${jobTitle}${department ? ` · ${department}` : ""}`
                : "What would you like to do today?"}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <Chip
              icon={<SecurityIcon sx={{ fontSize: 14 }} />}
              label={CLEARANCE_LABELS[clearanceLevel]}
              size="small"
              sx={{
                bgcolor: CLEARANCE_BG[clearanceLevel],
                color: CLEARANCE_COLORS[clearanceLevel],
                fontWeight: 700,
                fontSize: "0.7rem",
                height: 26,
                "& .MuiChip-icon": { color: "inherit" },
              }}
            />
            <Chip
              icon={<ShieldIcon sx={{ fontSize: 14 }} />}
              label={user?.role}
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: "0.7rem",
                height: 26,
              }}
            />
          </Stack>
        </Box>
      </Paper>

      {/* ── Stats Row ──────────────────────────────────────────────────────── */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Documents"
            value={stats.documents}
            icon={<FolderOpenIcon />}
            color="#14b8a6"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Channels"
            value={stats.channels}
            icon={<ForumIcon />}
            color="#8b5cf6"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Online Now"
            value={stats.onlineUsers}
            icon={<PeopleIcon />}
            color="#16a34a"
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Clearance"
            value={clearanceLevel}
            icon={<SecurityIcon />}
            color={CLEARANCE_COLORS[clearanceLevel]}
            loading={false}
          />
        </Grid>
      </Grid>

      {/* ── Quick Actions ──────────────────────────────────────────────────── */}
      <Box>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Quick Actions
        </Typography>
        <Grid container spacing={1.5}>
          {quickActions.map((action) => (
            <Grid item xs={12} sm={6} md={3} key={action.title}>
              <ActionCard {...action} />
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* ── Tips Row ───────────────────────────────────────────────────────── */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          gap: 2,
        }}
      >
        <Avatar
          sx={{
            bgcolor: "primary.main",
            opacity: 0.9,
            width: 36,
            height: 36,
            "& > svg": { fontSize: 18 },
          }}
        >
          <SmartToyIcon />
        </Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" fontWeight={600}>
            Tip: Use the AI Assistant to query your uploaded documents
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Upload documents first, then ask questions in natural language to get answers grounded in your files.
          </Typography>
        </Box>
      </Paper>
    </SicsPageContainer>
  );
}
