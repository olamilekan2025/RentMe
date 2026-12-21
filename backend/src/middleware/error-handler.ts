
import { Request, Response, NextFunction } from "express";

// Central error handler — mounted last in app.ts.
// Never leak stack traces or internals to clients.
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error("Unhandled API error:", error);

  if (res.headersSent) {
    return;
  }

  res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
}
