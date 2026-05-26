import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';

export interface AuthUser {
  id: String;
  email: String;
  role: Role;
}

// Extend Express Request object
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'disaster_relief_super_secret_jwt_key_2026';

export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1];

    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) {
        return res.status(403).json({ error: 'Access forbidden: invalid or expired token.' });
      }

      req.user = user as AuthUser;
      next();
    });
  } else {
    res.status(401).json({ error: 'Access unauthorized: missing authorization token.' });
  }
};

export const authorizeRoles = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Access unauthorized: user not authenticated.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access forbidden: Role '${req.user.role}' does not possess permissions for this operation.` });
    }

    next();
  };
};
