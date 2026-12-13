import type { AppDatabase } from '../../src/db/index.ts';
import { auditLogs } from '../../src/db/schema.ts';

export async function recordAuditLog(
  db: AppDatabase,
  entry: {
    userId: number | null;
    action: string;
    entityType: string;
    entityId?: number | null;
    oldValues?: unknown;
    newValues?: unknown;
  }
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: entry.userId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      oldValues: entry.oldValues !== undefined ? JSON.stringify(entry.oldValues) : null,
      newValues: entry.newValues !== undefined ? JSON.stringify(entry.newValues) : null,
    });
  } catch (error) {
    console.error('Failed to record audit log:', error);
  }
}
