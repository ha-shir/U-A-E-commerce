import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isVercel: process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV),
  port: Number(process.env.PORT) || 5000,
  appName: process.env.APP_NAME || 'MAISON ÉTOFFE',
  clientUrl: process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  adminUrl: process.env.ADMIN_URL || 'http://localhost:5174',
  mongoUri: process.env.MONGODB_URI || '',
  jwt: {
    accessSecret:
      process.env.JWT_SECRET ||
      process.env.JWT_ACCESS_SECRET ||
      'dev-access-secret-change-in-prod-64chars-min',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-prod-64chars-min',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresDays: Number(process.env.JWT_REFRESH_EXPIRES_DAYS) || 7,
  },
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  csrfSecret: process.env.CSRF_SECRET || 'dev-csrf-secret-change-in-prod',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'U & A Creations By Angel Rose <ua.creations01@gmail.com>',
  },
  stockReservationMinutes: Number(process.env.STOCK_RESERVATION_MINUTES) || 15,
  reconciliationIntervalMinutes: Number(process.env.RECONCILIATION_INTERVAL_MINUTES) || 10,
  initialAdminName: process.env.INITIAL_ADMIN_NAME || 'Super Admin',
  initialAdminEmail: process.env.INITIAL_ADMIN_EMAIL || '',
  initialAdminPassword: process.env.INITIAL_ADMIN_PASSWORD || '',
};
