import { Router } from "express";
import * as c from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.js";
import { loginLimiter } from "../middleware/rateLimit.js";
import { validateBody } from "../middleware/validate.js";
import { changePasswordSchema, loginSchema, updateMeSchema } from "../validators/auth.js";

const r = Router();
r.post("/login", loginLimiter, validateBody(loginSchema), c.login);
r.get("/me", authenticate, c.me);
r.patch("/me", authenticate, validateBody(updateMeSchema), c.updateMe);
r.post("/password", authenticate, loginLimiter, validateBody(changePasswordSchema), c.changePassword);
export default r;
