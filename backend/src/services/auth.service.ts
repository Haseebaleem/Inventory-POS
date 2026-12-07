import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { signToken } from "../middleware/auth.js";
import { AppError } from "../utils/errors.js";
import { audit, type Actor } from "./audit.service.js";
import { isDemoAccount } from "./demo.service.js";

const userSelect = { id: true, email: true, name: true, role: true, lastLoginAt: true, createdAt: true } as const;

// A real hash, so a wrong email costs the same time as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser", 10);

export async function login(email: string, password: string, ip?: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !ok) throw AppError.unauthorized("Wrong email or password");
  if (user.suspended) throw AppError.forbidden("This account is suspended. Ask the owner to restore it.");
  const updated = await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() }, select: userSelect });
  await audit({ userId: user.id, ip }, "AUTH_LOGIN", "User", user.id);
  return { token: signToken(user), user: updated };
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userSelect });
  if (!user) throw AppError.unauthorized();
  return user;
}

export async function updateMe(actor: Actor, name: string) {
  const user = await prisma.user.update({ where: { id: actor.userId }, data: { name }, select: userSelect });
  await audit(actor, "PROFILE_UPDATE", "User", actor.userId, { name });
  return user;
}

export async function changePassword(actor: Actor, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: actor.userId } });
  if (env.DEMO_MODE && isDemoAccount(user.email)) throw AppError.forbidden("Demo accounts keep their password so everyone can sign in");
  if (!(await bcrypt.compare(currentPassword, user.password))) throw AppError.badRequest("The current password is wrong");
  await prisma.user.update({ where: { id: user.id }, data: { password: await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS) } });
  await audit(actor, "PASSWORD_CHANGE", "User", user.id);
}
