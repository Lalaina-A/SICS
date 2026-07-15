import { Button, type ButtonProps, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';

interface SicsButtonProps extends ButtonProps {
  children: ReactNode;
}

export function SicsPrimaryButton({
  children,
  sx,
  ...rest
}: SicsButtonProps) {
  return (
    <Button
      variant="contained"
      sx={{
        borderRadius: 1.5,
        textTransform: 'none',
        fontWeight: 600,
        px: 3,
        ...sx,
      } as SxProps<Theme>}
      {...rest}
    >
      {children}
    </Button>
  );
}

export function SicsSecondaryButton({
  children,
  sx,
  ...rest
}: SicsButtonProps) {
  return (
    <Button
      variant="outlined"
      sx={{
        borderRadius: 1.5,
        textTransform: 'none',
        fontWeight: 600,
        px: 3,
        ...sx,
      } as SxProps<Theme>}
      {...rest}
    >
      {children}
    </Button>
  );
}

export default SicsPrimaryButton;
