import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { SESSION_COOKIE_NAME, verifySessionToken } from '../lib/jwt.ts';
import {
  findUserById,
  getOrCreateFirebaseUser,
  type PublicUserRecord,
} from '../db/queries.ts';

export interface AuthRequest extends Request {
  authUser?: PublicUserRecord;
  authMethod?: 'firebase' | 'cookie';
}

function isStateChangingMethod(method: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

function passesCookieCsrfCheck(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'PropNest') {
    return true;
  }
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = req.headers['x-forwarded-host'];
    const hostHeader = Array.isArray(forwardedHost)
      ? forwardedHost[0]
      : forwardedHost || req.headers.host;
    return Boolean(hostHeader && originHost === hostHeader.split(',')[0].trim());
  } catch {
    return false;
  }
}

export async function resolveAuthUser(req: AuthRequest): Promise<void> {
  if (req.authUser) return;

  // 1. Check Firebase Bearer ID token first
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const idToken = authHeader.slice('Bearer '.length).trim();
    if (idToken) {
      try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        if (decoded.email) {
          req.authUser = await getOrCreateFirebaseUser({
            uid: decoded.uid,
            email: decoded.email,
            name: typeof decoded.name === 'string' ? decoded.name : undefined,
            avatarUrl: typeof decoded.picture === 'string' ? decoded.picture : null,
          });
          req.authMethod = 'firebase';
          return;
        }
      } catch (err) {
        console.warn('Firebase token verification failed:', err instanceof Error ? err.message : err);
      }
    }
  }

  // 2. Fallback to HTTP-only session JWT cookie
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    const payload = await verifySessionToken(cookieToken);
    if (payload) {
      const user = await findUserById(payload.userId);
      if (user) {
        req.authUser = user;
        req.authMethod = 'cookie';
      }
    }
  }
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    await resolveAuthUser(req);
  } catch (err) {
    console.error('Optional auth resolution error:', err);
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    await resolveAuthUser(req);
    if (!req.authUser) {
      res.status(401).json({
        error: 'Please sign in to continue.',
        code: 'UNAUTHORIZED',
      });
      return;
    }
    if (
      req.authMethod === 'cookie' &&
      isStateChangingMethod(req.method) &&
      !passesCookieCsrfCheck(req)
    ) {
      res.status(403).json({
        error: 'Request origin could not be verified.',
        code: 'CSRF_BLOCKED',
      });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
};

export const requireRole = (allowedRoles: ('admin' | 'agent' | 'buyer')[]) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await resolveAuthUser(req);
      if (!req.authUser) {
        res.status(401).json({
          error: 'Please sign in to access this area.',
          code: 'UNAUTHORIZED',
        });
        return;
      }
      if (
        req.authMethod === 'cookie' &&
        isStateChangingMethod(req.method) &&
        !passesCookieCsrfCheck(req)
      ) {
        res.status(403).json({
          error: 'Request origin could not be verified.',
          code: 'CSRF_BLOCKED',
        });
        return;
      }
      if (!allowedRoles.includes(req.authUser.role as 'admin' | 'agent' | 'buyer')) {
        res.status(403).json({
          error: 'You do not have permission to perform this action.',
          code: 'FORBIDDEN',
        });
        return;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
};
