import { Router } from "express";
import { contactLimiter } from "../middleware/rateLimit.js";
import { validateBody } from "../middleware/validate.js";
import { createInquiry } from "../services/inquiry.service.js";
import { DEMO_ACCOUNTS } from "../services/demo.service.js";
import { env } from "../config/env.js";
import { contactSchema } from "../validators/public.js";

/** No sign-in needed. */
const r = Router();
r.post("/contact", contactLimiter, validateBody(contactSchema), async (req, res) => {
  const { website, ...input } = req.body;
  // A filled honeypot gets the same answer, so bots learn nothing.
  if (website) return void res.status(201).json({ ok: true });
  await createInquiry(input, req.ip);
  res.status(201).json({ ok: true });
});
/** Demo sign-ins for the login page (only on the public demo). */
r.get("/demo-accounts", (_req, res) => {
  res.json({ enabled: env.DEMO_MODE, accounts: env.DEMO_MODE ? DEMO_ACCOUNTS.map(({ email, password, name, role }) => ({ email, password, name, role })) : [] });
});
export default r;
