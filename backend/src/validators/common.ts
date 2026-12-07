import { z } from "zod";

export const idParam = z.object({ id: z.uuid("Invalid id") });

/** 10+ characters with upper case, lower case and a digit. */
export const password = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128)
  .regex(/[a-z]/, "Password needs a lower-case letter")
  .regex(/[A-Z]/, "Password needs an upper-case letter")
  .regex(/\d/, "Password needs a digit");

export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email"));
export const money = z.coerce.number().min(0).max(99_999_999).multipleOf(0.01, "At most 2 decimals");
const bool = z.enum(["true", "false"]).transform((v) => v === "true");
export const optionalBool = bool.optional();
/** Multipart forms send "" for an empty field. */
export const optionalText = (max: number) =>
  z.preprocess((v) => (v === "" ? null : v), z.string().trim().max(max).nullable().optional());
