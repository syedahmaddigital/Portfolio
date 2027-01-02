import dotenv from 'dotenv'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: join(__dirname, '..', '.env') })

const defaultOrigins =
  process.env.NODE_ENV === 'production'
    ? 'https://syedahmad.site,https://www.syedahmad.site'
    : 'http://localhost:5173,http://127.0.0.1:5173,https://syedahmad.site,https://www.syedahmad.site'

const rawOrigins = process.env.CLIENT_ORIGIN || defaultOrigins

function resolveTrustedAppUrl(raw) {
  const candidate = String(raw || '').trim().replace(/\/+$/, '')
  if (/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(candidate)) return candidate
  if (/^http:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/i.test(candidate)) return candidate
  return 'https://syedahmad.site'
}

const parsedExpiryHours = Number(process.env.INVITATION_EXPIRY_HOURS)
const invitationExpiryHours =
  Number.isFinite(parsedExpiryHours) && parsedExpiryHours >= 1 && parsedExpiryHours <= 168
    ? Math.round(parsedExpiryHours)
    : 24

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: (process.env.MONGO_URI || '').trim(),
  mongoDbName: (process.env.MONGO_DB_NAME || '').trim(),
  jwtSecret:
    (process.env.JWT_SECRET || '').trim() ||
    'dev-only-change-jwt-secret-in-env',
  verifiedOwnerAdminId: (process.env.VERIFIED_OWNER_ADMIN_ID || '6b35521b47f54b0343172964').trim(),
  verifiedOwnerEmail: (process.env.VERIFIED_OWNER_EMAIL || 'syedahmaddigital@gmail.com')
    .trim()
    .toLowerCase(),
  allowedOrigins: rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  appUrl: resolveTrustedAppUrl(process.env.APP_URL),
  invitationExpiryHours,
  mail: {
    resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
    from: (
      process.env.EMAIL_FROM ||
      process.env.MAIL_FROM ||
      'Syed Ahmad Digital <admin@auth.syedahmad.site>'
    ).trim(),
    allowDevEmails: String(process.env.ALLOW_DEV_EMAILS || '').toLowerCase() === 'true',
  },
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
    folder: (process.env.CLOUDINARY_FOLDER || 'syed-ahmad-digital').trim(),
  },
}
