/* ──────────────────────────────────────────────────────────────────────────────
   SICS MUI Theme Configuration
   Builds a complete MUI v5 theme using design tokens.
   Includes component-level overrides for consistent appearance.
   ────────────────────────────────────────────────────────────────────────────── */
import { createTheme, type ThemeOptions } from '@mui/material/styles';
import { colors, typography, radii, shadows, transitions } from './tokens';

/* ── Theme presets for color scheme switching ───────────────────────────────── */
export const THEME_PRESETS = [
  { name: 'Indigo', primary: '#6366f1', darkPrimary: '#818cf8', light: '#a5b4fc', dark: '#4f46e5' },
  { name: 'Blue', primary: '#3b82f6', darkPrimary: '#60a5fa', light: '#93c5fd', dark: '#2563eb' },
  { name: 'Emerald', primary: '#10b981', darkPrimary: '#34d399', light: '#6ee7b7', dark: '#059669' },
  { name: 'Rose', primary: '#f43f5e', darkPrimary: '#fb7185', light: '#fda4af', dark: '#e11d48' },
] as const;

/* ── Shared component overrides ─────────────────────────────────────────────── */
function getComponentOverrides(mode: 'light' | 'dark'): ThemeOptions['components'] {
  const isDark = mode === 'dark';

  return {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: radii.lg,
          padding: '8px 20px',
          fontSize: typography.sizes.sm,
          fontWeight: typography.weights.semibold,
          textTransform: 'none' as const,
          transition: transitions.smooth,
          '&:hover': {
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'translateY(0)',
          },
          '&:focus-visible': {
            outline: `2px solid ${isDark ? colors.accent.blue[400] : colors.accent.blue[500]}`,
            outlineOffset: '2px',
          },
        },
        contained: {
          boxShadow: isDark ? shadows.dark.sm : shadows.sm,
          '&:hover': {
            boxShadow: isDark ? shadows.dark.md : shadows.md,
          },
        },
        outlined: {
          borderColor: isDark ? colors.border.dark.default : colors.border.light.default,
          '&:hover': {
            borderColor: isDark ? colors.border.dark.strong : colors.border.light.strong,
            backgroundColor: isDark ? colors.background.dark.subtle : colors.background.light.subtle,
          },
        },
        text: {
          '&:hover': {
            backgroundColor: isDark ? colors.background.dark.subtle : colors.background.light.subtle,
          },
        },
        sizeSmall: {
          padding: '4px 12px',
          fontSize: typography.sizes.xs,
        },
        sizeLarge: {
          padding: '12px 28px',
          fontSize: typography.sizes.base,
        },
      },
    },

    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: radii.xl,
          border: `1px solid ${isDark ? colors.border.dark.subtle : colors.border.light.subtle}`,
          backgroundColor: isDark ? colors.background.dark.paper : colors.background.light.paper,
          backgroundImage: 'none',
          transition: transitions.smooth,
        },
      },
    },

    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: radii.xl,
          backgroundImage: 'none',
          backgroundColor: isDark ? colors.background.dark.paper : colors.background.light.paper,
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: radii.full,
          fontWeight: typography.weights.semibold,
          fontSize: typography.sizes.xs,
          height: 24,
        },
        sizeSmall: {
          height: 20,
          fontSize: '0.6875rem',
        },
      },
    },

    MuiTextField: {
      defaultProps: {
        size: 'small',
      },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: radii.lg,
            backgroundColor: isDark ? 'rgba(110, 118, 129, 0.08)' : 'rgba(0, 0, 0, 0.02)',
            transition: transitions.normal,
            '& fieldset': {
              borderColor: isDark ? colors.border.dark.default : colors.border.light.default,
              transition: transitions.normal,
            },
            '&:hover fieldset': {
              borderColor: isDark ? colors.border.dark.strong : colors.border.light.strong,
            },
            '&.Mui-focused fieldset': {
              borderColor: isDark ? colors.accent.blue[400] : colors.accent.blue[500],
              borderWidth: 1,
            },
          },
          '& .MuiInputLabel-root': {
            fontSize: typography.sizes.sm,
          },
        },
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: {
          fontSize: typography.sizes.sm,
          padding: '12px 16px',
          borderColor: isDark ? colors.border.dark.subtle : colors.border.light.subtle,
        },
        head: {
          fontWeight: typography.weights.semibold,
          fontSize: typography.sizes.xs,
          textTransform: 'uppercase' as const,
          letterSpacing: '0.05em',
          color: isDark ? colors.text.dark.secondary : colors.text.light.secondary,
          backgroundColor: isDark ? 'rgba(110, 118, 129, 0.06)' : 'rgba(0, 0, 0, 0.02)',
        },
      },
    },

MuiTableRow: {
  styleOverrides: {
    root: {
      transition: 'background-color 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      '&:hover': {
        backgroundColor: isDark ? 'rgba(110, 118, 129, 0.06)' : 'rgba(0, 0, 0, 0.015)',
      },
    },
  },
},

    MuiTabs: {
      styleOverrides: {
        indicator: {
          height: 2,
          borderRadius: 1,
        },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none' as const,
          fontWeight: typography.weights.medium,
          fontSize: typography.sizes.sm,
          minHeight: 44,
          transition: transitions.normal,
          '&.Mui-selected': {
            fontWeight: typography.weights.semibold,
            color: isDark ? colors.text.dark.primary : colors.text.light.primary,
          },
        },
      },
    },

    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: radii.xl,
          border: `1px solid ${isDark ? colors.border.dark.subtle : colors.border.light.subtle}`,
        },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontWeight: typography.weights.semibold,
          fontSize: typography.sizes.lg,
        },
      },
    },

    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: radii.lg,
          fontSize: typography.sizes.sm,
        },
        standardSuccess: {
          backgroundColor: isDark ? colors.semantic.success.bg.dark : colors.semantic.success.bg.light,
          color: isDark ? colors.semantic.success.text.dark : colors.semantic.success.text.light,
        },
        standardError: {
          backgroundColor: isDark ? colors.semantic.error.bg.dark : colors.semantic.error.bg.light,
          color: isDark ? colors.semantic.error.text.dark : colors.semantic.error.text.light,
        },
        standardWarning: {
          backgroundColor: isDark ? colors.semantic.warning.bg.dark : colors.semantic.warning.bg.light,
          color: isDark ? colors.semantic.warning.text.dark : colors.semantic.warning.text.light,
        },
        standardInfo: {
          backgroundColor: isDark ? colors.semantic.info.bg.dark : colors.semantic.info.bg.light,
          color: isDark ? colors.semantic.info.text.dark : colors.semantic.info.text.light,
        },
      },
    },

    MuiTooltip: {
      defaultProps: {
        arrow: true,
      },
      styleOverrides: {
        tooltip: {
          backgroundColor: isDark ? colors.background.dark.elevated : colors.gray[900],
          fontSize: typography.sizes.xs,
          fontWeight: typography.weights.medium,
          borderRadius: radii.md,
          padding: '6px 10px',
          boxShadow: isDark ? shadows.dark.lg : shadows.lg,
        },
        arrow: {
          color: isDark ? colors.background.dark.elevated : colors.gray[900],
        },
      },
    },

    MuiListItem: {
      styleOverrides: {
        root: {
          transition: transitions.normal,
        },
      },
    },

    MuiCircularProgress: {
      styleOverrides: {
        root: {
          color: isDark ? colors.accent.blue[400] : colors.accent.blue[500],
        },
      },
    },

    MuiSnackbar: {
      styleOverrides: {
        root: {
          '& .MuiSnackbarContent-root': {
            borderRadius: radii.lg,
          },
        },
      },
    },

    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: isDark ? colors.border.dark.subtle : colors.border.light.subtle,
        },
      },
    },
  };
}

/* ── Theme builder ──────────────────────────────────────────────────────────── */
export function buildSicsTheme(
  mode: 'light' | 'dark',
  primaryColor: string,
  lightColor?: string,
  darkColor?: string,
): ReturnType<typeof createTheme> {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: primaryColor,
        light: lightColor ?? (isDark ? colors.accent.blue[300] : colors.accent.blue[200]),
        dark: darkColor ?? (isDark ? colors.accent.blue[500] : colors.accent.blue[700]),
        contrastText: colors.white,
      },
      secondary: {
        main: isDark ? colors.accent.cyan[400] : colors.accent.cyan[600],
        contrastText: colors.white,
      },
      background: {
        default: isDark ? colors.background.dark.default : colors.background.light.default,
        paper: isDark ? colors.background.dark.paper : colors.background.light.paper,
      },
      text: {
        primary: isDark ? colors.text.dark.primary : colors.text.light.primary,
        secondary: isDark ? colors.text.dark.secondary : colors.text.light.secondary,
        disabled: isDark ? colors.text.dark.disabled : colors.text.light.disabled,
      },
      divider: isDark ? colors.border.dark.default : colors.border.light.default,
      error: {
        main: isDark ? colors.semantic.error.dark : colors.semantic.error.light,
      },
      warning: {
        main: isDark ? colors.semantic.warning.dark : colors.semantic.warning.light,
      },
      success: {
        main: isDark ? colors.semantic.success.dark : colors.semantic.success.light,
      },
      info: {
        main: isDark ? colors.semantic.info.dark : colors.semantic.info.light,
      },
    },
    typography: {
      fontFamily: typography.fontFamily,
      h1: {
        fontWeight: typography.weights.bold,
        letterSpacing: '-0.025em',
        lineHeight: typography.lineHeights.tight,
      },
      h2: {
        fontWeight: typography.weights.bold,
        letterSpacing: '-0.02em',
        lineHeight: typography.lineHeights.tight,
      },
      h3: {
        fontWeight: typography.weights.bold,
        letterSpacing: '-0.015em',
        lineHeight: typography.lineHeights.tight,
      },
      h4: {
        fontWeight: typography.weights.bold,
        letterSpacing: '-0.01em',
        lineHeight: typography.lineHeights.snug,
      },
      h5: {
        fontWeight: typography.weights.semibold,
        letterSpacing: '-0.01em',
        lineHeight: typography.lineHeights.snug,
      },
      h6: {
        fontWeight: typography.weights.semibold,
        lineHeight: typography.lineHeights.snug,
      },
      subtitle1: {
        fontWeight: typography.weights.medium,
        lineHeight: typography.lineHeights.snug,
      },
      subtitle2: {
        fontWeight: typography.weights.medium,
        lineHeight: typography.lineHeights.snug,
      },
      body1: {
        fontWeight: typography.weights.regular,
        lineHeight: typography.lineHeights.relaxed,
        fontSize: typography.sizes.base,
      },
      body2: {
        fontWeight: typography.weights.regular,
        lineHeight: typography.lineHeights.normal,
        fontSize: typography.sizes.sm,
      },
      caption: {
        fontSize: typography.sizes.xs,
        lineHeight: typography.lineHeights.normal,
        color: isDark ? colors.text.dark.secondary : colors.text.light.secondary,
      },
      overline: {
        fontSize: typography.sizes.xs,
        fontWeight: typography.weights.semibold,
        letterSpacing: '0.08em',
        textTransform: 'uppercase' as const,
      },
      button: {
        fontWeight: typography.weights.semibold,
        letterSpacing: '0.01em',
      },
    },
    shape: {
      borderRadius: radii.lg,
    },
    shadows: [
      'none',
      shadows.xs,
      shadows.sm,
      shadows.sm,
      shadows.md,
      shadows.md,
      shadows.lg,
      shadows.lg,
      shadows.xl,
      shadows.xl,
      shadows.xl,
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
      shadows['2xl'],
    ] as any,
    components: getComponentOverrides(mode),
  });
}
