import { Card, CardContent, type CardProps, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';

interface SicsCardProps extends CardProps {
  children: ReactNode;
  /** Removes default padding from CardContent */
  noPadding?: boolean;
}

export function SicsCard({
  children,
  noPadding = false,
  sx,
  ...rest
}: SicsCardProps) {
  return (
    <Card
      sx={{
        borderRadius: 2,
        transition: 'all 0.2s cubic-bezier(0.2, 0, 0, 1)',
        ...sx,
      } as SxProps<Theme>}
      {...rest}
    >
      {noPadding ? children : <CardContent>{children}</CardContent>}
    </Card>
  );
}

export default SicsCard;
