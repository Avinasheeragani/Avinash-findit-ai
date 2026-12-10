import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env if present, then server/.env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const runtimeJwtFallback = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/findit_ai',
  jwtSecret: process.env.JWT_SECRET?.trim() || runtimeJwtFallback,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiApiKey:
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ? process.env.GEMINI_API_KEY.trim()
      : '',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  appUrl: process.env.APP_URL || '',
  maxFileSize: Number(process.env.MAX_FILE_SIZE || 5242880),
  demoMode: process.env.DEMO_MODE !== 'false',
  demoAdminEmail: process.env.DEMO_ADMIN_EMAIL || 'elena.vance@northbridge.edu',
  demoAdminPassword: process.env.DEMO_ADMIN_PASSWORD?.trim() || '',
};
