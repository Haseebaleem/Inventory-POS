import type { Request } from "express";
import { currentUser } from "../middleware/auth.js";
import type { Actor } from "../services/audit.service.js";

export const actorOf = (req: Request): Actor => ({ userId: currentUser(req).id, ip: req.ip });
/** Route params are validated by `validateParams`; this reads the id. */
export const idOf = (req: Request) => String(req.params.id);
