import {
  Card,
  CardContent,
  Avatar,
  Typography,
  Box,
  type SxProps,
  type Theme,
} from '@mui/material';
import type { ReactNode } from 'react';

interface SicsStatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  color?: string;
  sx?: SxProps<Theme>;
}

export function SicsStatCard({
  title,
  value,
  icon,
  color = 'primary.main',
  sx,
}: SicsStatCardProps) {
  return (
    <Card
      sx={{
        height: '100%',
        ...sx,
      } as SxProps<Theme>}
    >
      <CardContent
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          p: 2.5,
          '&:last-child': { pb: 2.5 },
        }}
      >
        <Avatar
          sx={{
            bgcolor: `${color}15`,
            color,
            width: 48,
            height: 48,
            '& > svg': { fontSize: 24 },
          }}
        >
          {icon}
        </Avatar>
        <Box>
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            fontSize="0.8125rem"
          >
            {title}
          </Typography>
          <Typography variant="h5" fontWeight={800}>
            {value}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default SicsStatCard;
