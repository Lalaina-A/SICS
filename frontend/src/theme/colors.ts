/* ──────────────────────────────────────────────────────────────────────────────
   SICS Semantic Color Maps
   Centralized role / clearance / status / health color definitions.
   Consumed by SICS primitives and page components.
   ────────────────────────────────────────────────────────────────────────────── */

export const ROLE_COLORS: Record<string, string> = {
  ADMIN: '#dc2626',
  MANAGER: '#d97706',
  USER: '#16a34a',
} as const;

export const ROLE_BG: Record<string, string> = {
  ADMIN: 'rgba(220, 38, 38, 0.08)',
  MANAGER: 'rgba(217, 119, 6, 0.08)',
  USER: 'rgba(22, 163, 74, 0.08)',
} as const;

export const CLEARANCE_COLORS: Record<number, string> = {
  1: '#16a34a',
  2: '#3b82f6',
  3: '#d97706',
  4: '#dc2626',
} as const;

export const CLEARANCE_BG: Record<number, string> = {
  1: 'rgba(22, 163, 74, 0.08)',
  2: 'rgba(59, 130, 246, 0.08)',
  3: 'rgba(217, 119, 6, 0.08)',
  4: 'rgba(220, 38, 38, 0.08)',
} as const;

export const CLEARANCE_LABELS: Record<number, string> = {
  1: 'PUBLIC',
  2: 'INTERNAL',
  3: 'CONFIDENTIAL',
  4: 'SECRET',
} as const;

export const CLEARANCE_SHORT: Record<number, string> = {
  1: 'L1',
  2: 'L2',
  3: 'L3',
  4: 'L4',
} as const;

export const STATUS_COLORS: Record<string, string> = {
  ONLINE: '#16a34a',
  OFFLINE: '#9ca3af',
  AWAY: '#d97706',
} as const;

export const HEALTH_COLORS: Record<string, string> = {
  healthy: '#16a34a',
  unhealthy: '#dc2626',
  degraded: '#d97706',
  unreachable: '#9ca3af',
} as const;

export const DOCUMENT_STATUS = {
  processing: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.08)', label: 'Processing' },
  completed: { color: '#16a34a', bg: 'rgba(22, 163, 74, 0.08)', label: 'Completed' },
  failed: { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.08)', label: 'Failed' },
} as const;

export const SEVERITY_COLORS = {
  critical: { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.08)' },
  high: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.08)' },
  medium: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.05)' },
  low: { color: '#16a34a', bg: 'rgba(22, 163, 74, 0.05)' },
} as const;

export const AUDIT_STATUS_COLORS: Record<string, { color: string; bg: string }> = {
  success: { color: '#16a34a', bg: 'rgba(22, 163, 74, 0.08)' },
  failed: { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.08)' },
  error: { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.08)' },
};

export const ACCENT_COLORS = {
  purple: { color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.08)' },
  blue: { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.08)' },
  teal: { color: '#14b8a6', bg: 'rgba(20, 184, 166, 0.08)' },
  pink: { color: '#ec4899', bg: 'rgba(236, 72, 153, 0.08)' },
} as const;

/* ── Utility: resolve a role color with fallback ───────────────────────────── */
export function getRoleColor(role?: string): string {
  return ROLE_COLORS[role ?? ''] ?? '#9ca3af';
}

export function getRoleBg(role?: string): string {
  return ROLE_BG[role ?? ''] ?? 'rgba(156, 163, 175, 0.08)';
}

export function getClearanceColor(level?: number): string {
  return CLEARANCE_COLORS[level ?? 0] ?? '#9ca3af';
}

export function getClearanceBg(level?: number): string {
  return CLEARANCE_BG[level ?? 0] ?? 'rgba(156, 163, 175, 0.08)';
}

export function getClearanceLabel(level?: number): string {
  return CLEARANCE_LABELS[level ?? 0] ?? 'UNCLASSIFIED';
}

export function getStatusColor(status?: string): string {
  return STATUS_COLORS[status ?? ''] ?? '#9ca3af';
}

export function getHealthColor(status?: string): string {
  return HEALTH_COLORS[status ?? ''] ?? '#9ca3af';
}
