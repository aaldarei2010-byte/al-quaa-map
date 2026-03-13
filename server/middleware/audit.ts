import { Request } from "express";
import { db } from "../lib/db/index.js";
import { auditLogs } from "../lib/db/schema.js";

export async function logAudit(
  req: Request,
  action: string,
  entityType: string,
  entityId?: string,
  changes?: Record<string, unknown>,
  metadata?: Record<string, unknown>,
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: req.user?.id || null,
      companyId: req.user?.companyId || null,
      action,
      entityType,
      entityId: entityId || null,
      changes: changes || null,
      metadata: metadata || null,
      ipAddress: req.ip || req.socket.remoteAddress || null,
      userAgent: req.headers["user-agent"] || null,
    });
  } catch (err) {
    console.error("Audit log failed:", err);
  }
}
