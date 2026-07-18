/**
 * Centralized audit helper — sends events to the admin service audit endpoint.
 * Auth service keeps its own local AuditLog (Prisma) for internal queries,
 * and this fires events to the admin service for cross-service visibility.
 */

const ADMIN_SERVICE_URL =
  process.env.ADMIN_SERVICE_URL || "http://admin-service:8002";
const INTERNAL_SERVICE_TOKEN =
  process.env.INTERNAL_SERVICE_TOKEN || "internal-service-token";

interface AuditPayload {
  user_id?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  changes?: Record<string, unknown>;
  reason?: string;
}

export async function emitAuditLog(payload: AuditPayload): Promise<void> {
  try {
    const res = await fetch(`${ADMIN_SERVICE_URL}/audit/logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${INTERNAL_SERVICE_TOKEN}`,
      },
      body: JSON.stringify({
        user_id: payload.user_id ?? null,
        action: payload.action,
        resource_type: payload.resource_type,
        resource_id: payload.resource_id ?? null,
        changes: payload.changes ?? null,
        reason: payload.reason ?? null,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      console.warn(
        `[audit] Admin service returned ${res.status} for action=${payload.action}`,
      );
    }
  } catch (err: any) {
    console.warn(`[audit] Failed to emit to admin service: ${err.message}`);
  }
}
