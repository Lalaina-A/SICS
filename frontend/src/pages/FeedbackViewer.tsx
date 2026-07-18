import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Divider,
  Paper,
  Button,
} from "@mui/material";
import { useState, useEffect } from "react";
import FeedbackIcon from "@mui/icons-material/Feedback";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import StarHalfIcon from "@mui/icons-material/StarHalf";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import RefreshIcon from "@mui/icons-material/Refresh";
import api from "../api/client";
import {
  SicsPageContainer,
  SicsSectionHeader,
  SicsStatusChip,
  SicsLoadingState,
  SicsEmptyState,
  SicsStatCard,
} from "../components/sics";

interface FeedbackDetails {
  rating?: number;
  comment?: string;
  query?: string;
  response?: string;
  [key: string]: unknown;
}

interface AuditEntry {
  id: number;
  user_id: number;
  action: string;
  resource_type: string;
  resource_id: string;
  details: FeedbackDetails | string | null;
  ip_address: string;
  status: string;
  created_at: string;
}

function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1;
        if (rating >= starValue) {
          return (
            <StarIcon key={i} sx={{ fontSize: 18, color: "warning.main" }} />
          );
        }
        if (rating >= starValue - 0.5) {
          return (
            <StarHalfIcon
              key={i}
              sx={{ fontSize: 18, color: "warning.main" }}
            />
          );
        }
        return (
          <StarBorderIcon
            key={i}
            sx={{ fontSize: 18, color: "text.disabled" }}
          />
        );
      })}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ ml: 0.5, fontWeight: 500 }}
      >
        {rating}/{max}
      </Typography>
    </Box>
  );
}

function parseDetails(raw: FeedbackDetails | string | null): FeedbackDetails {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as FeedbackDetails;
    } catch {
      return { comment: raw };
    }
  }
  return raw;
}

function FeedbackCard({ entry }: { entry: AuditEntry }) {
  const details = parseDetails(entry.details);
  const { rating, comment, query, response, ...rest } = details;

  const extraKeys = Object.keys(rest).filter(
    (k) => rest[k] !== undefined && rest[k] !== null && rest[k] !== "",
  );

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent sx={{ "&:last-child": { pb: 2 } }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 1,
            mb: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <PersonOutlineIcon
              fontSize="small"
              sx={{ color: "text.secondary" }}
            />
            <Typography variant="subtitle2" fontWeight={600}>
              User #{entry.user_id}
            </Typography>
            {entry.resource_type && (
              <Chip
                label={entry.resource_type}
                size="small"
                variant="outlined"
                sx={{ fontSize: "0.6875rem", height: 20 }}
              />
            )}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {rating != null && <StarRating rating={rating} />}
            <SicsStatusChip
              variant={entry.status === "success" ? "success" : "neutral"}
              label={entry.status}
            />
          </Box>
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            mb: comment || query ? 1.5 : 0,
          }}
        >
          <AccessTimeIcon sx={{ fontSize: 13, color: "text.disabled" }} />
          <Typography variant="caption" color="text.secondary">
            {new Date(entry.created_at).toLocaleString()}
          </Typography>
        </Box>

        {query && (
          <>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.25, fontWeight: 600 }}
            >
              Query
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                mb: 1,
                fontStyle: "italic",
                borderLeft: 3,
                borderColor: "divider",
                pl: 1.5,
              }}
            >
              {query}
            </Typography>
          </>
        )}

        {comment && (
          <>
            {query && <Divider sx={{ my: 1 }} />}
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.25, fontWeight: 600 }}
            >
              Feedback
            </Typography>
            <Typography variant="body2" color="text.primary">
              {comment}
            </Typography>
          </>
        )}

        {response && (
          <>
            <Divider sx={{ my: 1 }} />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.25, fontWeight: 600 }}
            >
              Response
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {response}
            </Typography>
          </>
        )}

        {extraKeys.length > 0 && (
          <>
            <Divider sx={{ my: 1 }} />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5, fontWeight: 600 }}
            >
              Additional details
            </Typography>
            <Box
              component="pre"
              sx={{
                m: 0,
                p: 1,
                bgcolor: "action.hover",
                borderRadius: 1,
                fontSize: "0.6875rem",
                fontFamily: "monospace",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                color: "text.secondary",
              }}
            >
              {JSON.stringify(
                Object.fromEntries(extraKeys.map((k) => [k, rest[k]])),
                null,
                2,
              )}
            </Box>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function FeedbackViewer() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchFeedback();
  }, []);

  const fetchFeedback = async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await api.get("/admin/audit/logs", {
        params: { action: "FEEDBACK", limit: 50 },
      });
      setEntries(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to fetch feedback entries:", err);
      setError(true);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  const ratedEntries = entries.filter((e) => {
    const d = parseDetails(e.details);
    return d.rating != null;
  });

  const avgRating =
    ratedEntries.length > 0
      ? ratedEntries.reduce((sum, e) => {
          const d = parseDetails(e.details);
          return sum + (d.rating ?? 0);
        }, 0) / ratedEntries.length
      : null;

  return (
    <SicsPageContainer>
      <SicsSectionHeader
        title="Feedback Viewer"
        subtitle="User-submitted feedback and RLHF ratings"
        icon={<FeedbackIcon />}
      />

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} md={3}>
          <SicsStatCard
            title="Total Feedback"
            value={loading ? "\u2014" : entries.length}
            icon={<FeedbackIcon />}
            color="#58a6ff"
          />
        </Grid>
        {avgRating != null && (
          <Grid item xs={12} sm={6} md={3}>
            <SicsStatCard
              title="Average Rating"
              value={`${avgRating.toFixed(1)}`}
              icon={<StarIcon />}
              color="#d29922"
            />
          </Grid>
        )}
        {ratedEntries.length > 0 && (
          <Grid item xs={12} sm={6} md={3}>
            <SicsStatCard
              title="Rated Entries"
              value={ratedEntries.length}
              icon={<StarIcon />}
              color="#3fb950"
            />
          </Grid>
        )}
      </Grid>

      {loading ? (
        <SicsLoadingState />
      ) : error ? (
        <Paper sx={{ p: 4, textAlign: "center" }}>
          <Typography color="error" sx={{ mb: 2 }}>
            Failed to load feedback. Please try again later.
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchFeedback}
          >
            Retry
          </Button>
        </Paper>
      ) : entries.length === 0 ? (
        <SicsEmptyState
          icon={<FeedbackIcon />}
          title="No feedback submitted yet"
          description="Feedback entries will appear here once users submit ratings or comments."
        />
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {entries.map((entry) => (
            <FeedbackCard key={entry.id} entry={entry} />
          ))}
        </Box>
      )}
    </SicsPageContainer>
  );
}
