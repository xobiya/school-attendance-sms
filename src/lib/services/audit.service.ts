import "server-only";
import { db } from "@/lib/db";

export type AuditAction =
  | "ATTENDANCE_SAVED"
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_DELETED"
  | "TEACHER_CLASSES_ASSIGNED"
  | "SMS_MANUAL_RETRY";

export type AuditEntity = "AttendanceRecord" | "User" | "TeacherClass" | "Notification";

/**
 * Writes an immutable audit log entry for sensitive operations
 * (attendance edits, user changes, manual SMS retries).
 * Never throws so it cannot break the primary business action.
 */
export async function writeAuditLog(params: {
  userId: string;
  action: AuditAction;
  entity: AuditEntity;
  entityId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.orm.public.AuditLog.create({
      userId: params.userId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      metadata: (params.metadata ?? {}) as any,
    });
  } catch (err) {
    console.error("Failed to write audit log:", err instanceof Error ? err.message : "Unknown error");
  }
}
