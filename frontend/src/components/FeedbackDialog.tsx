import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Rating,
  CircularProgress,
} from "@mui/material";
import FeedbackIcon from "@mui/icons-material/Feedback";
import StarIcon from "@mui/icons-material/Star";
import { useAuthStore } from "../store/authStore";
import { useNotificationStore } from "../store/notificationStore";
import api from "../api/client";

interface FeedbackDialogProps {
  open: boolean;
  onClose: () => void;
  query?: string;
}

export default function FeedbackDialog({
  open,
  onClose,
  query = "",
}: FeedbackDialogProps) {
  const { user } = useAuthStore();
  const { notify, notifyError } = useNotificationStore();
  const [rating, setRating] = useState<number | null>(0);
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
          query: query || undefined,
        },
        reason: `Feedback from user ${user?.username || user?.id}`,
      });
      notify("Feedback submitted successfully", "success");
      handleClose();
    } catch (err) {
      notifyError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    setComment("");
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <FeedbackIcon color="primary" />
        Submit Feedback
      </DialogTitle>

      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 3, pt: "12px !important" }}>
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            How would you rate your experience?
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
          multiline
          rows={4}
          label="Your feedback"
          placeholder="Tell us what you think about SICS..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {query && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 1,
              bgcolor: "action.hover",
              border: 1,
              borderColor: "divider",
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Related Query
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>
              {query}
            </Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={handleClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={submitting || !rating || rating === 0}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {submitting ? "Submitting..." : "Submit"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
