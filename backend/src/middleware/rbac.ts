import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';

/**
 * Role-based access control middleware.
 * Must be placed after `authenticate`.
 */
export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Forbidden: insufficient permissions for this action',
      });
      return;
    }

    next();
  };
}
