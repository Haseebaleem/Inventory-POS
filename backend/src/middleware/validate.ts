import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { AppError } from "../utils/errors.js";

/** Replace req.body with the parsed value (defaults applied, unknown keys stripped). */
export const validateBody =
  (schema: z.ZodType) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const r = schema.safeParse(req.body ?? {});
    if (!r.success) return next(r.error);
    req.body = r.data;
    next();
  };

/** Express 5's req.query is read-only: the parsed query goes to res.locals.query. */
export const validateQuery =
  (schema: z.ZodType) =>
  (req: Request, res: Response, next: NextFunction) => {
    const r = schema.safeParse(req.query);
    if (!r.success) return next(r.error);
    res.locals.query = r.data;
    next();
  };

export const queryOf = <T>(res: Response) => res.locals.query as T;

/** `:id` must be a UUID: anything else is a 404 without touching the database. */
export const validateId = (req: Request, _res: Response, next: NextFunction) => {
  const id = String(req.params.id ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return next(AppError.notFound());
  }
  next();
};
