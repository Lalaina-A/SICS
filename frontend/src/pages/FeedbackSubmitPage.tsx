import { useState } from "react";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  CircularProgress,
} from "@mui/material";
import FeedbackIcon from "@mui/icons-material/Feedback";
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
  const [query, setQuery] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!comment.trim()) {
      notify("Please enter your feedback", "warning");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/admin/audit/logs", {
        action: "FEEDBACK",
        resource_type: "USER_FEEDBACK",
        changes: {
          comment: comment.trim(),
          query: query.trim() || undefined,
        },
        reason: `Feedback from user ${user?.username || user?.id}`,
      });
      notify("Thank you! Your feedback has been submitted.", "success");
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
        subtitle="Help us improve SICS with your feedback"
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
          autoFocus
        />

        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={submitting || !comment.trim()}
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
