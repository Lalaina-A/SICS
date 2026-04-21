import { Box, Typography, Paper } from '@mui/material';
export default function FriendsManager() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>Friendship Management</Typography>
      <Paper sx={{ p: 2 }}>
        <Typography>Friends list and requests placeholder.</Typography>
      </Paper>
    </Box>
  );
}
