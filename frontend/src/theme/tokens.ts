/* ──────────────────────────────────────────────────────────────────────────────
   SICS Design Tokens
   Central source of truth for all visual constants.
   Every value here is intentionally chosen for a security/intelligence product.
   ────────────────────────────────────────────────────────────────────────────── */

export const colors = {
  /* ── Base palette ─────────────────────────────────────────────────────────── */
  black: '#000000',
  white: '#ffffff',

  /* ── Neutrals (warm-tinted grays for a clean, modern feel) ──────────────── */
  gray: {
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#eeeeee',
    300: '#e0e0e0',
    400: '#bdbdbd',
    500: '#9e9e9e',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121',
    950: '#121212',
  },

  /* ── Semantic backgrounds ─────────────────────────────────────────────────── */
  background: {
    dark: {
      default: '#0d1117',
      paper: '#161b22',
      elevated: '#1c2128',
      overlay: 'rgba(0, 0, 0, 0.6)',
      subtle: 'rgba(110, 118, 129, 0.1)',
    },
    light: {
      default: '#ffffff',
      paper: '#ffffff',
      elevated: '#ffffff',
      overlay: 'rgba(0, 0, 0, 0.4)',
      subtle: 'rgba(0, 0, 0, 0.03)',
    },
  },

  /* ── Border ───────────────────────────────────────────────────────────────── */
  border: {
    dark: {
      default: 'rgba(110, 118, 129, 0.2)',
      subtle: 'rgba(110, 118, 129, 0.1)',
      strong: 'rgba(110, 118, 129, 0.4)',
    },
    light: {
      default: 'rgba(0, 0, 0, 0.08)',
      subtle: 'rgba(0, 0, 0, 0.04)',
      strong: 'rgba(0, 0, 0, 0.15)',
    },
  },

  /* ── Text ─────────────────────────────────────────────────────────────────── */
  text: {
    dark: {
      primary: '#e6edf3',
      secondary: '#8b949e',
      disabled: '#484f58',
      inverse: '#0d1117',
    },
    light: {
      primary: '#111827',
      secondary: '#6b7280',
      disabled: '#d1d5db',
      inverse: '#ffffff',
    },
  },

  /* ── Accent / Primary ─────────────────────────────────────────────────────── */
  accent: {
    blue: {
      50: '#eef2ff',
      100: '#e0e7ff',
      200: '#c7d2fe',
      300: '#a5b4fc',
      400: '#818cf8',
      500: '#6366f1',
      600: '#4f46e5',
      700: '#4338ca',
      800: '#3730a3',
      900: '#312e81',
    },
    cyan: {
      400: '#22d3ee',
      500: '#06b6d4',
      600: '#0891b2',
    },
  },

  /* ── Semantic states ──────────────────────────────────────────────────────── */
  semantic: {
    success: {
      light: '#16a34a',
      dark: '#22c55e',
      bg: { light: '#f0fdf4', dark: 'rgba(34, 197, 94, 0.12)' },
      text: { light: '#166534', dark: '#22c55e' },
    },
    warning: {
      light: '#d97706',
      dark: '#f59e0b',
      bg: { light: '#fffbeb', dark: 'rgba(245, 158, 11, 0.12)' },
      text: { light: '#92400e', dark: '#f59e0b' },
    },
    error: {
      light: '#dc2626',
      dark: '#ef4444',
      bg: { light: '#fef2f2', dark: 'rgba(239, 68, 68, 0.12)' },
      text: { light: '#991b1b', dark: '#ef4444' },
    },
    info: {
      light: '#2563eb',
      dark: '#60a5fa',
      bg: { light: '#eff6ff', dark: 'rgba(96, 165, 250, 0.12)' },
      text: { light: '#1e40af', dark: '#60a5fa' },
    },
  },
} as const;

/* ── Typography scale ───────────────────────────────────────────────────────── */
export const typography = {
  fontFamily: '"Inter", "Roboto", "Helvetica Neue", "Arial", sans-serif',
  weights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  sizes: {
    xs: '0.75rem',
    sm: '0.8125rem',
    base: '0.875rem',
    md: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
  },
  lineHeights: {
    tight: 1.2,
    snug: 1.375,
    normal: 1.5,
    relaxed: 1.625,
    loose: 1.75,
  },
} as const;

/* ── Spacing scale (4px base) ──────────────────────────────────────────────── */
export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
} as const;

/* ── Border radius scale ───────────────────────────────────────────────────── */
export const radii = {
  none: 0,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  '3xl': 24,
  full: 9999,
} as const;

/* ── Elevation / shadow scale ──────────────────────────────────────────────── */
export const shadows = {
  none: 'none',
  xs: '0 1px 2px rgba(0, 0, 0, 0.05)',
  sm: '0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  dark: {
    sm: '0 1px 3px rgba(0, 0, 0, 0.3)',
    md: '0 4px 6px rgba(0, 0, 0, 0.4)',
    lg: '0 10px 15px rgba(0, 0, 0, 0.4)',
    xl: '0 20px 25px rgba(0, 0, 0, 0.5)',
  },
} as const;

/* ── Z-index scale ─────────────────────────────────────────────────────────── */
export const zIndex = {
  hide: -1,
  base: 0,
  dropdown: 1000,
  sticky: 1100,
  drawer: 1200,
  modal: 1300,
  popover: 1400,
  toast: 1500,
  tooltip: 1600,
} as const;

/* ── Transition tokens ─────────────────────────────────────────────────────── */
export const transitions = {
  fast: '120ms cubic-bezier(0.2, 0, 0, 1)',
  normal: '200ms cubic-bezier(0.2, 0, 0, 1)',
  smooth: '300ms cubic-bezier(0.2, 0, 0, 1)',
  slow: '400ms cubic-bezier(0.2, 0, 0, 1)',
  spring: '300ms cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const;
