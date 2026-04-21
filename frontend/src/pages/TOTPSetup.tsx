import { Box, Typography, Paper } from '@mui/material';
export default function TOTPSetup() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>2FA / TOTP Setup</Typography>
      <Paper sx={{ p: 2 }}>
        <Typography>TOTP setup qr code flow placeholder.</Typography>
      </Paper>
    </Box>
  );
}
