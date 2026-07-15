import { Box, type BoxProps, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';

interface SicsPageContainerProps extends Omit<BoxProps, 'children' | 'maxWidth'> {
  children: ReactNode;
  /** Maximum width constraint (defaults to 'lg') */
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | false;
  /** Vertical padding */
  paddingY?: number;
  /** Whether to apply standard page padding */
  padded?: boolean;
}

export function SicsPageContainer({
  children,
  maxWidth = 'lg',
  paddingY = 3,
  padded = true,
  sx,
  ...rest
}: SicsPageContainerProps) {
  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: maxWidth === false ? '100%' : {
          sm: 600,
          md: 900,
          lg: 1200,
          xl: 1536,
        }[maxWidth],
        mx: 'auto',
        px: padded ? { xs: 1.5, sm: 2, md: 3 } : 0,
        py: paddingY,
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        minHeight: 0,
        ...sx,
      } as SxProps<Theme>}
      {...rest}
    >
      {children}
    </Box>
  );
}

export default SicsPageContainer;
