import type { Request, Response, NextFunction } from "express";

interface IError extends Error {
  statusCode: number;
}

export const glopalErrorHandler = (
  error: IError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const status = error.statusCode || 500;
  return res.status(status).json({
    message: error.message || "Internal Server Error",
    cause: error.cause,
    stack: error.stack,
    error,
  });
};
