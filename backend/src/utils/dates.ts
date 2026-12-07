const DAY = 24 * 60 * 60 * 1000;

/** All business days are UTC days. */
export const startOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
export const endOfDay = (d: Date) => new Date(startOfDay(d).getTime() + DAY - 1);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const dayKey = (d: Date) => d.toISOString().slice(0, 10);
/** YYYYMMDD, used in sale numbers and as the advisory-lock key. */
export const compactDay = (d: Date) => dayKey(d).replaceAll("-", "");
