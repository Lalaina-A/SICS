import { Chip, type ChipProps } from '@mui/material';

type SemanticVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface SicsStatusChipProps extends Omit<ChipProps, 'color' | 'variant'> {
  /** Semantic color variant */
  variant?: SemanticVariant;
  /** Render with filled background (default) or outlined */
  filled?: boolean;
}

const variantStyles: Record<
  SemanticVariant,
  { light: { bg: string; color: string }; dark: { bg: string; color: string } }
> = {
  success: {
    light: { bg: 'rgba(46, 164, 78, 0.1)', color: '#2da44e' },
    dark: { bg: 'rgba(63, 185, 80, 0.15)', color: '#3fb950' },
  },
  warning: {
    light: { bg: 'rgba(191, 135, 0, 0.1)', color: '#bf8700' },
    dark: { bg: 'rgba(210, 153, 34, 0.15)', color: '#d29922' },
  },
  error: {
    light: { bg: 'rgba(207, 34, 46, 0.1)', color: '#cf222e' },
    dark: { bg: 'rgba(248, 81, 73, 0.15)', color: '#f85149' },
  },
  info: {
    light: { bg: 'rgba(9, 105, 218, 0.1)', color: '#0969da' },
    dark: { bg: 'rgba(88, 166, 255, 0.15)', color: '#58a6ff' },
  },
  neutral: {
    light: { bg: 'rgba(0, 0, 0, 0.06)', color: '#656d76' },
    dark: { bg: 'rgba(110, 118, 129, 0.15)', color: '#8b949e' },
  },
};

export function SicsStatusChip({
  variant = 'neutral',
  filled = true,
  label,
  sx,
  ...rest
}: SicsStatusChipProps) {
  const styles = variantStyles[variant];

  return (
    <Chip
      label={label}
      size="small"
      sx={{
        fontWeight: 600,
        fontSize: '0.6875rem',
        height: 22,
        ...(filled
          ? {
              bgcolor: (t: any) =>
                t?.palette?.mode === 'dark' ? styles.dark.bg : styles.light.bg,
              color: (t: any) =>
                t?.palette?.mode === 'dark' ? styles.dark.color : styles.light.color,
            }
          : {
              borderColor: (t: any) =>
                t?.palette?.mode === 'dark' ? styles.dark.color : styles.light.color,
              color: (t: any) =>
                t?.palette?.mode === 'dark' ? styles.dark.color : styles.light.color,
              bgcolor: 'transparent',
            }),
        '& .MuiChip-label': { px: 1.25 },
        ...sx,
      }}
      variant={filled ? 'filled' : 'outlined'}
      {...rest}
    />
  );
}

export default SicsStatusChip;
