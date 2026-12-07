/** An error with an HTTP status that the error handler turns into `{ error: { code, message, details } }`. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }

  static badRequest = (message: string, details?: unknown) => new AppError(400, "BAD_REQUEST", message, details);
  static unauthorized = (message = "Please sign in") => new AppError(401, "UNAUTHORIZED", message);
  static forbidden = (message = "You do not have access to this") => new AppError(403, "FORBIDDEN", message);
  static notFound = (message = "Not found") => new AppError(404, "NOT_FOUND", message);
  static conflict = (message: string) => new AppError(409, "CONFLICT", message);
}
