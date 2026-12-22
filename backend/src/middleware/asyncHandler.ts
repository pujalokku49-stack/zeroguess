import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Wraps async Express handlers so rejected promises forward to the error middleware.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
