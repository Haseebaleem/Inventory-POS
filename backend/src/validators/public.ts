import { z } from "zod";
import { email } from "./common.js";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email,
  company: z.string().trim().max(120).optional(),
  topic: z.enum(["general", "demo", "pricing", "support"]).default("general"),
  message: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(3000),
  /** Honeypot: people never fill it; bots usually do. */
  website: z.string().max(0).optional(),
});
