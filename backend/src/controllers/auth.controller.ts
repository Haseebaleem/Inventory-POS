import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth.js";
import * as auth from "../services/auth.service.js";
import { actorOf } from "./helpers.js";

export const login = async (req: Request, res: Response) => {
  res.json(await auth.login(req.body.email, req.body.password, req.ip));
};
export const me = async (req: Request, res: Response) => {
  res.json({ user: await auth.me(currentUser(req).id) });
};
export const updateMe = async (req: Request, res: Response) => {
  res.json({ user: await auth.updateMe(actorOf(req), req.body.name) });
};
export const changePassword = async (req: Request, res: Response) => {
  await auth.changePassword(actorOf(req), req.body.currentPassword, req.body.newPassword);
  res.json({ ok: true });
};
