import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const displayName = name?.trim() || cleanEmail.split('@')[0] || 'Tournament Administrator';

    // Check if any admin already exists so the first organizer or configured owner gets admin role
    const existingAdmins = await db
      .select({ id: users.id, uid: users.uid })
      .from(users)
      .where(eq(users.role, 'admin'));

    const envAdminEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
    const isOwnerEmail =
      cleanEmail === 'karimbettane94@gmail.com' ||
      cleanEmail === 'abdou@atlas.com' ||
      (Boolean(envAdminEmail) && cleanEmail === envAdminEmail);

    const existingSelf = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const assignedRole =
      existingSelf[0]?.role ?? (existingAdmins.length === 0 || isOwnerEmail ? 'admin' : 'viewer');

    const result = await db
      .insert(users)
      .values({
        uid,
        name: displayName,
        email: cleanEmail,
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          name: displayName,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
