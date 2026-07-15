import { Box, Typography, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';

interface SicsEmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  sx?: SxProps<Theme>;
}

export function SicsEmptyState({
  icon,
  title,
  description,
  action,
  sx,
}: SicsEmptyStateProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 8,
        px: 3,
        textAlign: 'center',
        ...sx,
      } as SxProps<Theme>}
    >
      {icon && (
        <Box sx={{ color: 'text.disabled', mb: 2, '& > svg': { fontSize: 48 } }}>
          {icon}
        </Box>
      )}
      <Typography variant="h6" color="text.secondary" fontWeight={600} gutterBottom>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: action ? 2 : 0, maxWidth: 400 }}>
          {description}
        </Typography>
      )}
      {action}
    </Box>
  );
}

export default SicsEmptyState;
