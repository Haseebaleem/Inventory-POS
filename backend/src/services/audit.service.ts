import { logger } from "../config/logger.js";
import { prisma } from "../config/prisma.js";
import { Prisma } from "../generated/prisma/client.js";

/** Who did it and from where: passed from controllers into services. */
export interface Actor {
  userId: string;
  ip?: string | undefined;
}

type Db = Prisma.TransactionClient | typeof prisma;

export async function audit(
  actor: Actor | { userId: null; ip?: string | undefined },
  action: string,
  entityType: string,
  entityId: string | null,
  metadata?: Prisma.InputJsonValue,
  db: Db = prisma,
) {
  try {
    await db.auditLog.create({
      data: { userId: actor.userId, action, entityType, entityId, metadata: metadata ?? Prisma.JsonNull, ipAddress: actor.ip ?? null },
    });
  } catch (e) {
    // Inside a transaction the failure must surface (the transaction is already aborted).
    if (db !== prisma) throw e;
    logger.warn(`Audit write failed for ${action}: ${(e as Error).message}`);
  }
}
