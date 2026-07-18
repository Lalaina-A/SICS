import { useState } from "react";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Rating,
  CircularProgress,
} from "@mui/material";
import FeedbackIcon from "@mui/icons-material/Feedback";
import StarIcon from "@mui/icons-material/Star";
import { useAuthStore } from "../store/authStore";
import { useNotificationStore } from "../store/notificationStore";
import api from "../api/client";
import {
  SicsPageContainer,
  SicsSectionHeader,
} from "../components/sics";

export default function FeedbackSubmitPage() {
  const { user } = useAuthStore();
  const { notify, notifyError } = useNotificationStore();
  const [rating, setRating] = useState<number | null>(0);
  const [query, setQuery] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!rating || rating === 0) {
      notify("Please select a rating", "warning");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/admin/audit/logs", {
        action: "FEEDBACK",
        resource_type: "USER_FEEDBACK",
        changes: {
          rating,
          comment: comment.trim() || undefined,
          query: query.trim() || undefined,
        },
        reason: `Feedback from user ${user?.username || user?.id}`,
      });
      notify("Thank you! Your feedback has been submitted.", "success");
      setRating(0);
      setQuery("");
      setComment("");
    } catch (err) {
      notifyError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SicsPageContainer>
      <SicsSectionHeader
        title="Submit Feedback"
        subtitle="Help us improve SICS with your feedback and ratings"
        icon={<FeedbackIcon />}
      />

      <Paper
        sx={{
          maxWidth: 640,
          p: 4,
          display: "flex",
          flexDirection: "column",
          gap: 3,
        }}
      >
        <Box>
          <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>
            Rate your experience
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Rating
              value={rating}
              onChange={(_, newValue) => setRating(newValue)}
              size="large"
              emptyIcon={<StarIcon fontSize="inherit" sx={{ opacity: 0.3 }} />}
            />
            {rating != null && rating > 0 && (
              <Typography variant="body2" color="text.secondary">
                {rating}/5
              </Typography>
            )}
          </Box>
        </Box>

        <TextField
          fullWidth
          label="Related query (optional)"
          placeholder="If this feedback is about a specific query, paste it here..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          multiline
          rows={2}
        />

        <TextField
          fullWidth
          label="Your feedback"
          placeholder="Tell us what you think about SICS, what works well, what could be improved..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          multiline
          rows={5}
        />

        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={submitting || !rating || rating === 0}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <FeedbackIcon />}
            sx={{ minWidth: 160 }}
          >
            {submitting ? "Submitting..." : "Submit Feedback"}
          </Button>
        </Box>
      </Paper>
    </SicsPageContainer>
  );
}
