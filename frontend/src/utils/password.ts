import { z } from "zod";

/** Same rule as the server: 10+ characters with upper case, lower case and a digit. */
export const passwordRule = z
  .string()
  .min(10, "At least 10 characters")
  .max(128)
  .regex(/[a-z]/, "Add a lower-case letter")
  .regex(/[A-Z]/, "Add an upper-case letter")
  .regex(/\d/, "Add a digit");
