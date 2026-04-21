import { Box, Typography, Paper } from '@mui/material';
export default function QueryHistory() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>Query History</Typography>
      <Paper sx={{ p: 2 }}>
        <Typography>RAG Query History placeholder.</Typography>
      </Paper>
    </Box>
  );
}
