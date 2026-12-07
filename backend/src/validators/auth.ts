import { z } from "zod";
import { email, password } from "./common.js";

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(128) });
export const updateMeSchema = z.object({ name: z.string().trim().min(1).max(80) });
export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword: password })
  .refine((v) => v.currentPassword !== v.newPassword, { path: ["newPassword"], message: "Choose a different password" });
