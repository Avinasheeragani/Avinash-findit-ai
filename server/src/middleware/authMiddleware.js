import jwt from 'jsonwebtoken';
import { env } from '../config/environment.js';
import { repos } from '../models/index.js';

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await repos.users.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'Invalid authentication session.' });
    }

    req.user = {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      campusId: user.campusId,
      department: user.department,
      profileImage: user.profileImage || '',
    };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return next();

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await repos.users.findById(decoded.sub);
    if (user) {
      req.user = {
        id: String(user._id),
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        campusId: user.campusId,
        department: user.department,
      };
    }
  } catch {
    // ignore optional token errors
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access forbidden. Required role: ${roles.join(' or ')}.` });
    }
    next();
  };
}
