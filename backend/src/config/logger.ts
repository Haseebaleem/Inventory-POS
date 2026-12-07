import winston from "winston";
import { env } from "./env.js";

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: env.isProd
    ? combine(timestamp(), errors({ stack: true }), json())
    : combine(
        colorize(),
        timestamp({ format: "HH:mm:ss" }),
        errors({ stack: true }),
        printf(({ level, message, timestamp: ts, stack }) => `${ts} ${level} ${String(stack ?? message)}`),
      ),
  transports: [new winston.transports.Console({ silent: env.isTest })],
});
