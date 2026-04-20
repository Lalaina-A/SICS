import { NextFunction, Response, Request } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../prisma';
import { JwtPayload, UserDTO } from '../types';

const JWT_SECRET = process.env.JWT_SECRET as string;

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token = req.headers['authorization']?.split(' ')[1];

    if (!token && req.cookies?.accessToken)
      token = req.cookies.accessToken;

    if (!token) {
      res.status(401).json({ success: false, message: 'Access token required' });
      return;
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        res.status(401).json({ success: false, message: 'Token expired' });
        return;
      }
      res.status(403).json({ success: false, message: 'Invalid token' });
      return;
    }

    if (decoded.purpose && decoded.purpose !== 'access') {
      res.status(403).json({ success: false, message: 'Invalid token purpose' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      res.status(401).json({ success: false, message: 'User not found' });
      return;
    }

    const userDTO: UserDTO = {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar_url: user.avatar_url,
      role: user.role,
      clearance_level: user.clearance_level,
    };

    req.user = userDTO;
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Authentication error' });
  }
};

export const authenticate2FAToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token = req.headers['authorization']?.split(' ')[1];

    if (!token && req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      res.status(401).json({ success: false, message: '2FA token required' });
      return;
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        res.status(401).json({ success: false, message: 'Token expired' });
        return;
      }
      res.status(403).json({ success: false, message: 'Invalid token' });
      return;
    }

    if (decoded.purpose !== '2fa_verification') {
      res.status(403).json({ success: false, message: 'Invalid token purpose' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    if (!user) {
      res.status(401).json({ success: false, message: 'User not found' });
      return;
    }

    const userDTO: UserDTO = {
      id: user.id,
      username: user.username,
      email: user.email,
      avatar_url: user.avatar_url,
      role: user.role,
      clearance_level: user.clearance_level,
    };

    req.user = userDTO;
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: 'Authentication error' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
      });
      return;
    }
    next();
  };
};