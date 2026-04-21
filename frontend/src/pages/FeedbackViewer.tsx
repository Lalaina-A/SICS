import { Box, Typography, Paper } from '@mui/material';
export default function FeedbackViewer() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>Feedback Viewer</Typography>
      <Paper sx={{ p: 2 }}>
        <Typography>Feedback and RLHF ratings placeholder.</Typography>
      </Paper>
    </Box>
  );
}
