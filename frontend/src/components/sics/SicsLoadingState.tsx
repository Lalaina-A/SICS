import { Box, CircularProgress, Typography, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';

interface SicsLoadingStateProps {
  /** Optional message to display below the spinner */
  message?: string;
  /** Full viewport height loading state */
  fullHeight?: boolean;
  /** Custom content to render instead of the default spinner */
  children?: ReactNode;
  sx?: SxProps<Theme>;
}

export function SicsLoadingState({
  message,
  fullHeight = false,
  children,
  sx,
}: SicsLoadingStateProps) {
  if (children) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          p: 4,
          ...sx,
        } as SxProps<Theme>}
      >
        {children}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 2,
        p: 6,
        ...(fullHeight ? { flex: 1, minHeight: 200 } : {}),
        ...sx,
      } as SxProps<Theme>}
    >
      <CircularProgress size={32} />
      {message && (
        <Typography variant="body2" color="text.secondary">
          {message}
        </Typography>
      )}
    </Box>
  );
}

export default SicsLoadingState;
