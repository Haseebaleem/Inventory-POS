import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import type { Role } from "../generated/prisma/client.js";
import { AppError } from "../utils/errors.js";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const signToken = (user: { id: string; role: Role }) =>
  jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions);

/** Bearer JWT; the user is read again on every request, so a suspension takes effect at once. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(AppError.unauthorized());
  let sub: string;
  try {
    sub = (jwt.verify(header.slice(7), env.JWT_SECRET) as { sub: string }).sub;
  } catch {
    return next(AppError.unauthorized("Your session has expired. Please sign in again."));
  }
  const user = await prisma.user.findUnique({ where: { id: sub }, select: { id: true, email: true, name: true, role: true, suspended: true } });
  if (!user) return next(AppError.unauthorized());
  if (user.suspended) return next(AppError.forbidden("This account is suspended"));
  req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!roles.includes(req.user.role)) return next(AppError.forbidden());
    next();
  };

/** The signed-in user; only call behind `authenticate`. */
export const currentUser = (req: Request): AuthUser => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};
