"use server";

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/guards";

export type AuditLogItem = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  entity: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

/**
 * Lists recent audit log entries (Admin only).
 */
export async function listAuditLogsAction(limit: number = 100): Promise<AuditLogItem[]> {
  await requireAdmin();

  const [logs, users] = await Promise.all([
    db.orm.public.AuditLog.all(),
    db.orm.public.User.all(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));

  return logs
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    })
    .slice(0, limit)
    .map((log) => {
      const u = userMap.get(log.userId);
      return {
        id: log.id,
        userId: log.userId,
        userName: u?.name || "System",
        userEmail: u?.email || "",
        action: log.action,
        entity: log.entity,
        entityId: log.entityId,
        metadata: (log.metadata as Record<string, unknown>) || {},
        createdAt: log.createdAt ? new Date(log.createdAt).toISOString() : new Date().toISOString(),
      };
    });
}
