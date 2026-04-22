import {
  Container,
  Paper,
  Box,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Chip,
  Divider,
} from "@mui/material";
import { useState, useEffect } from "react";
import FeedbackIcon from "@mui/icons-material/Feedback";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import StarHalfIcon from "@mui/icons-material/StarHalf";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import api from "../api/client";

// ─── Types ────────────────────────────────────────────────────────────────────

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

// ─── Star Rating ──────────────────────────────────────────────────────────────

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
        color="textSecondary"
        sx={{ ml: 0.5, fontWeight: 500 }}
      >
        {rating}/{max}
      </Typography>
    </Box>
  );
}

// ─── Detail parser ────────────────────────────────────────────────────────────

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

// ─── Single feedback card ─────────────────────────────────────────────────────

function FeedbackCard({ entry }: { entry: AuditEntry }) {
  const details = parseDetails(entry.details);
  const { rating, comment, query, response, ...rest } = details;

  // Build the remaining detail keys to display (excluding already-rendered ones)
  const extraKeys = Object.keys(rest).filter(
    (k) => rest[k] !== undefined && rest[k] !== null && rest[k] !== "",
  );

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent sx={{ "&:last-child": { pb: 2 } }}>
        {/* Card header: user + timestamp + status */}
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
                sx={{ fontSize: "0.7rem", height: 20 }}
              />
            )}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {rating != null && <StarRating rating={rating} />}
            <Chip
              label={entry.status}
              size="small"
              color={entry.status === "success" ? "success" : "default"}
              variant="outlined"
              sx={{ textTransform: "capitalize" }}
            />
          </Box>
        </Box>

        {/* Timestamp */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            mb: comment || query ? 1.5 : 0,
          }}
        >
          <AccessTimeIcon sx={{ fontSize: 13, color: "text.disabled" }} />
          <Typography variant="caption" color="textSecondary">
            {new Date(entry.created_at).toLocaleString()}
          </Typography>
        </Box>

        {/* Query that prompted the feedback */}
        {query && (
          <>
            <Typography
              variant="caption"
              color="textSecondary"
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
                borderLeft: "3px solid",
                borderColor: "divider",
                pl: 1.5,
              }}
            >
              {query}
            </Typography>
          </>
        )}

        {/* Main comment / feedback text */}
        {comment && (
          <>
            {query && <Divider sx={{ my: 1 }} />}
            <Typography
              variant="caption"
              color="textSecondary"
              sx={{ display: "block", mb: 0.25, fontWeight: 600 }}
            >
              Feedback
            </Typography>
            <Typography variant="body2" color="text.primary">
              {comment}
            </Typography>
          </>
        )}

        {/* Abbreviated response preview */}
        {response && (
          <>
            <Divider sx={{ my: 1 }} />
            <Typography
              variant="caption"
              color="textSecondary"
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

        {/* Any remaining detail fields rendered as compact JSON */}
        {extraKeys.length > 0 && (
          <>
            <Divider sx={{ my: 1 }} />
            <Typography
              variant="caption"
              color="textSecondary"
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
                fontSize: "0.72rem",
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

// ─── Page ─────────────────────────────────────────────────────────────────────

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

  // Compute average rating from entries that carry one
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
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Page header */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h4"
          component="h1"
          sx={{ display: "flex", alignItems: "center", gap: 1 }}
        >
          <FeedbackIcon />
          Feedback Viewer
        </Typography>
        <Typography variant="body2" color="textSecondary">
          User-submitted feedback and RLHF ratings
        </Typography>
      </Box>

      {/* Summary stat cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2, height: "100%" }}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom variant="body2">
                Total Feedback
              </Typography>
              <Typography variant="h5" fontWeight={600}>
                {loading ? "—" : entries.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {avgRating != null && (
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2, height: "100%" }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom variant="body2">
                  Average Rating
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Typography variant="h5" fontWeight={600}>
                    {avgRating.toFixed(1)}
                  </Typography>
                  <StarIcon sx={{ color: "warning.main", fontSize: 22 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}

        {ratedEntries.length > 0 && (
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2, height: "100%" }}>
              <CardContent>
                <Typography color="textSecondary" gutterBottom variant="body2">
                  Rated Entries
                </Typography>
                <Typography variant="h5" fontWeight={600}>
                  {ratedEntries.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      {/* Main content */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Paper sx={{ p: 4, textAlign: "center", borderRadius: 2 }}>
          <Typography color="error">
            Failed to load feedback. Please try again later.
          </Typography>
        </Paper>
      ) : entries.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: "center", borderRadius: 2 }}>
          <FeedbackIcon sx={{ fontSize: 56, color: "text.disabled", mb: 2 }} />
          <Typography variant="h6" color="textSecondary" gutterBottom>
            No feedback submitted yet
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Feedback entries will appear here once users submit ratings or
            comments.
          </Typography>
        </Paper>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {entries.map((entry) => (
            <FeedbackCard key={entry.id} entry={entry} />
          ))}
        </Box>
      )}
    </Container>
  );
}
