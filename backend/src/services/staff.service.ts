import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { Role } from "../generated/prisma/client.js";
import { addDays, startOfDay } from "../utils/dates.js";
import { AppError } from "../utils/errors.js";
import { audit, type Actor } from "./audit.service.js";
import { isDemoAccount } from "./demo.service.js";

const select = { id: true, email: true, name: true, role: true, suspended: true, lastLoginAt: true, createdAt: true } as const;

export async function listStaff() {
  const staff = await prisma.user.findMany({ where: { role: Role.CASHIER }, select, orderBy: { createdAt: "asc" } });
  // Each cashier's sales over the last 30 days (completed only), for the staff table.
  const since = addDays(startOfDay(new Date()), -29);
  const stats = await prisma.sale.groupBy({
    by: ["cashierId"],
    where: { status: "COMPLETED", createdAt: { gte: since } },
    _count: { _all: true },
    _sum: { total: true },
  });
  const byId = new Map(stats.map((s) => [s.cashierId, s]));
  return staff.map((u) => ({
    ...u,
    demo: env.DEMO_MODE && isDemoAccount(u.email),
    sales30d: byId.get(u.id)?._count._all ?? 0,
    revenue30d: (byId.get(u.id)?._sum.total ?? 0).toString(),
  }));
}

export async function createStaff(actor: Actor, input: { email: string; password: string; name: string }) {
  if (await prisma.user.findUnique({ where: { email: input.email } })) throw AppError.conflict("That email is already in use");
  const user = await prisma.user.create({
    data: { email: input.email, name: input.name, role: Role.CASHIER, password: await bcrypt.hash(input.password, env.BCRYPT_ROUNDS) },
    select,
  });
  await audit(actor, "STAFF_CREATE", "User", user.id, { email: user.email, name: user.name });
  return user;
}

async function cashier(id: string) {
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u || u.role !== Role.CASHIER) throw AppError.notFound("Cashier not found");
  return u;
}

const guardDemo = (email: string, what: string) => {
  if (env.DEMO_MODE && isDemoAccount(email)) throw AppError.forbidden(`Demo cashiers cannot be ${what}, so every visitor can try them. Add your own cashier to try this.`);
};

export async function setSuspended(actor: Actor, id: string, suspended: boolean) {
  const u = await cashier(id);
  if (suspended) guardDemo(u.email, "suspended");
  const updated = await prisma.user.update({ where: { id }, data: { suspended }, select });
  await audit(actor, suspended ? "STAFF_SUSPEND" : "STAFF_UNSUSPEND", "User", id, { email: u.email });
  return updated;
}

export async function resetPassword(actor: Actor, id: string, password: string) {
  const u = await cashier(id);
  guardDemo(u.email, "given a new password");
  await prisma.user.update({ where: { id }, data: { password: await bcrypt.hash(password, env.BCRYPT_ROUNDS) } });
  await audit(actor, "STAFF_PASSWORD_RESET", "User", id, { email: u.email });
}

/** A cashier with sales is suspended instead (their sales keep their name). */
export async function deleteStaff(actor: Actor, id: string) {
  const u = await cashier(id);
  guardDemo(u.email, "deleted");
  const sales = await prisma.sale.count({ where: { cashierId: id } });
  if (sales > 0) {
    await prisma.user.update({ where: { id }, data: { suspended: true } });
    await audit(actor, "STAFF_SOFT_DELETE", "User", id, { email: u.email, sales });
    return { deleted: false, suspended: true };
  }
  await prisma.$transaction([
    prisma.stockMovement.deleteMany({ where: { actorId: id } }),
    prisma.auditLog.updateMany({ where: { userId: id }, data: { userId: null } }),
    prisma.user.delete({ where: { id } }),
  ]);
  await audit(actor, "STAFF_DELETE", "User", id, { email: u.email });
  return { deleted: true, suspended: false };
}
