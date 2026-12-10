import bcrypt from 'bcryptjs';
import { env } from '../config/environment.js';
import { repos } from '../models/index.js';
import { signToken } from '../middleware/authMiddleware.js';

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage || '',
    campusId: user.campusId || '',
    department: user.department || 'Campus Member',
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { fullName, email, password, role = 'user', department = 'General Studies' } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await repos.users.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Never allow self-registering as admin via public signup
    const safeRole = role === 'finder' ? 'finder' : 'user';
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await repos.users.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: safeRole,
      campusId: `NB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      department: department.trim(),
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    const user = await repos.users.findOne({ email: normalizedEmail });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user });
}

export async function logout(_req, res) {
  return res.json({ success: true, message: 'Signed out cleanly.' });
}

export async function getAdminBootstrapStatus(_req, res, next) {
  try {
    const admin = await repos.users.findOne({ role: 'admin' });
    const adminClaimed = Boolean(admin && admin.passwordHash);
    return res.json({
      adminClaimed,
      demoMode: env.demoMode,
      adminEmail: admin?.email || env.demoAdminEmail,
    });
  } catch (err) {
    next(err);
  }
}

// One-time secure first-run admin setup when DEMO_ADMIN_PASSWORD env var is not configured
export async function claimAdmin(req, res, next) {
  try {
    const { fullName, email, password } = req.body;
    const existingAdmin = await repos.users.findOne({ role: 'admin' });
    if (existingAdmin && existingAdmin.passwordHash) {
      return res.status(403).json({
        error: 'Administrator account is already claimed. Sign in with your administrator credentials.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    let adminUser;

    if (existingAdmin) {
      adminUser = await repos.users.findByIdAndUpdate(existingAdmin._id, {
        fullName: fullName?.trim() || existingAdmin.fullName,
        email: email?.trim().toLowerCase() || existingAdmin.email,
        passwordHash,
      });
    } else {
      adminUser = await repos.users.create({
        fullName: fullName?.trim() || 'Dr. Elena Vance',
        email: (email || env.demoAdminEmail).trim().toLowerCase(),
        passwordHash,
        role: 'admin',
        campusId: 'NB-STAFF-0042',
        department: 'Campus Security & Lost Property',
      });
    }

    const token = signToken(adminUser);
    return res.status(201).json({
      token,
      user: sanitizeUser(adminUser),
    });
  } catch (err) {
    next(err);
  }
}

// Demo-mode role switcher for non-privileged demo personas (student/user and finder)
export async function demoLogin(req, res, next) {
  try {
    if (!env.demoMode) {
      return res.status(403).json({ error: 'Demo mode login is disabled.' });
    }
    const { role = 'user' } = req.body;
    if (!['user', 'finder'].includes(role)) {
      return res.status(403).json({
        error: 'Demo quick switch only supports user and finder roles. Administrators must sign in with credentials.',
      });
    }
    const user = await repos.users.findOne({ role });
    if (!user) {
      return res.status(404).json({ error: 'Demo account not seeded yet.' });
    }
    const token = signToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}
