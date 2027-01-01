import crypto from 'node:crypto'
import { isDbConnected } from '../config/db.js'
import { normalizeRole } from '../middleware/authMiddleware.js'
import Admin from '../models/Admin.js'
import LoginHistory from '../models/LoginHistory.js'
import { recordActivity } from '../utils/activity.js'
import {
  hashCode,
  hashPassword,
  parseDeviceLabel,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
  verifyTotpCode,
} from '../utils/security.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function logLoginEvent({ adminId = null, email, status, req }) {
  try {
    await LoginHistory.create({
      adminId,
      email,
      status,
      ip: String(req.ip || '').slice(0, 64),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 240),
      deviceLabel: parseDeviceLabel(req.headers['user-agent']),
    })
  } catch {
    // Never block auth on history write errors
  }
}

function issueSessionPayload(admin) {
  const role = normalizeRole(admin.role)
  const tv = typeof admin.tokenVersion === 'number' ? admin.tokenVersion : 0
  const token = signAuthToken({
    sub: String(admin._id),
    email: admin.email,
    name: admin.name,
    role,
    tv,
  })
  return {
    token,
    admin: {
      id: String(admin._id),
      name: admin.name,
      email: admin.email,
      role,
      twoFactorEnabled: Boolean(admin.twoFactorEnabled),
      lastLoginAt: admin.lastLoginAt,
    },
  }
}

export async function loginAdmin(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')

    if (!EMAIL_RE.test(email) || password.length < 6) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter a valid email and password.',
      })
    }

    if (!isDbConnected()) {
      return res.status(503).json({
        ok: false,
        error: 'Database is currently offline.',
      })
    }

    const admin = await Admin.findOne({ email }).select('+passwordHash +passwordSalt +twoFactorSecret')
    if (!admin || admin.active === false || !verifyPassword(password, admin.passwordSalt, admin.passwordHash)) {
      await logLoginEvent({ adminId: admin?._id || null, email, status: 'failed', req })
      return res.status(401).json({
        ok: false,
        error: 'Invalid email or password.',
      })
    }

    // Two-Factor Authentication step
    if (admin.twoFactorEnabled && admin.twoFactorSecret) {
      const tempToken = signAuthToken(
        {
          sub: String(admin._id),
          email: admin.email,
          type: '2fa_pending',
        },
        300, // 5 minutes
      )
      return res.json({
        ok: true,
        requires2FA: true,
        tempToken,
      })
    }

    admin.lastLoginAt = new Date()
    await admin.save()

    await Promise.all([
      logLoginEvent({ adminId: admin._id, email: admin.email, status: 'success', req }),
      recordActivity({
        action: 'Admin signed in',
        detail: admin.email,
        category: 'auth',
        actor: admin.name,
      }),
    ])

    return res.json({ ok: true, ...issueSessionPayload(admin) })
  } catch (err) {
    return next(err)
  }
}

export async function verifyAdmin2FA(req, res, next) {
  try {
    const tempToken = String(req.body?.tempToken || '')
    const code = String(req.body?.code || '').trim()

    const payload = verifyAuthToken(tempToken)
    if (!payload || payload.type !== '2fa_pending') {
      return res.status(401).json({ ok: false, error: '2FA session expired. Please sign in again.' })
    }

    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const admin = await Admin.findById(payload.sub).select('+twoFactorSecret +twoFactorBackupCodes')
    if (!admin || admin.active === false) {
      return res.status(401).json({ ok: false, error: 'Admin account not found.' })
    }

    let verified = verifyTotpCode(admin.twoFactorSecret, code, 1)
    if (!verified && Array.isArray(admin.twoFactorBackupCodes) && admin.twoFactorBackupCodes.length) {
      const hashedInput = hashCode(code)
      const idx = admin.twoFactorBackupCodes.indexOf(hashedInput)
      if (idx !== -1) {
        verified = true
        admin.twoFactorBackupCodes.splice(idx, 1)
      }
    }

    if (!verified) {
      await logLoginEvent({ adminId: admin._id, email: admin.email, status: '2fa_failed', req })
      return res.status(401).json({
        ok: false,
        error: 'Invalid 2FA verification code or backup code.',
      })
    }

    admin.lastLoginAt = new Date()
    await admin.save()

    await Promise.all([
      logLoginEvent({ adminId: admin._id, email: admin.email, status: 'success', req }),
      recordActivity({
        action: 'Admin signed in (2FA verified)',
        detail: admin.email,
        category: 'auth',
        actor: admin.name,
      }),
    ])

    return res.json({ ok: true, ...issueSessionPayload(admin) })
  } catch (err) {
    return next(err)
  }
}

export async function requestPasswordReset(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid admin email.' })
    }
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const admin = await Admin.findOne({ email }).select('+resetCodeHash +resetCodeExpiresAt')
    if (admin && admin.active !== false) {
      const resetCode = String(crypto.randomInt(100000, 999999))
      admin.resetCodeHash = hashCode(resetCode)
      admin.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000)
      await admin.save()

      await logLoginEvent({ adminId: admin._id, email: admin.email, status: 'reset_requested', req })
      // Log recovery code only on server console for secure owner access when SMTP is not configured
      console.info(`[Admin Password Reset] Email: ${admin.email} | 15-min Code: ${resetCode}`)
    }

    return res.json({
      ok: true,
      message:
        'If this admin email exists, a 6-digit recovery code has been generated (valid for 15 minutes). Check your server logs or configured inbox to complete the reset.',
    })
  } catch (err) {
    return next(err)
  }
}

export async function completePasswordReset(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const code = String(req.body?.code || '').trim()
    const newPassword = String(req.body?.newPassword || '')

    if (!EMAIL_RE.test(email) || !/^\d{6}$/.test(code) || newPassword.length < 8) {
      return res.status(400).json({
        ok: false,
        error: 'Valid email, 6-digit recovery code, and new password (min 8 chars) are required.',
      })
    }
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const admin = await Admin.findOne({ email }).select(
      '+passwordHash +passwordSalt +resetCodeHash +resetCodeExpiresAt',
    )
    if (
      !admin ||
      !admin.resetCodeHash ||
      !admin.resetCodeExpiresAt ||
      admin.resetCodeExpiresAt.getTime() < Date.now() ||
      admin.resetCodeHash !== hashCode(code)
    ) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid or expired recovery code. Please request a new code.',
      })
    }

    const { salt, passwordHash } = hashPassword(newPassword)
    admin.passwordSalt = salt
    admin.passwordHash = passwordHash
    admin.resetCodeHash = ''
    admin.resetCodeExpiresAt = null
    admin.tokenVersion = (admin.tokenVersion || 0) + 1
    await admin.save()

    await Promise.all([
      logLoginEvent({ adminId: admin._id, email: admin.email, status: 'password_reset', req }),
      recordActivity({
        action: 'Admin password reset via recovery code',
        detail: admin.email,
        category: 'auth',
        actor: admin.name,
      }),
    ])

    return res.json({
      ok: true,
      message: 'Password reset successfully. All previous sessions have been signed out.',
    })
  } catch (err) {
    return next(err)
  }
}

export async function getAdminProfile(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.json({ ok: true, admin: req.admin, db: 'offline' })
    }
    const admin = await Admin.findById(req.admin.id).lean()
    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Admin account not found.' })
    }
    return res.json({
      ok: true,
      db: 'connected',
      admin: {
        id: String(admin._id),
        name: admin.name,
        email: admin.email,
        role: normalizeRole(admin.role),
        twoFactorEnabled: Boolean(admin.twoFactorEnabled),
        lastLoginAt: admin.lastLoginAt,
      },
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminPassword(req, res, next) {
  try {
    const currentPassword = String(req.body?.currentPassword || '')
    const newPassword = String(req.body?.newPassword || '')

    if (!currentPassword || newPassword.length < 8) {
      return res.status(400).json({
        ok: false,
        error: 'Current password and a new password (at least 8 characters) are required.',
      })
    }

    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const admin = await Admin.findById(req.admin.id).select('+passwordHash +passwordSalt')
    if (!admin || !verifyPassword(currentPassword, admin.passwordSalt, admin.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Current password is incorrect.' })
    }

    const { salt, passwordHash } = hashPassword(newPassword)
    admin.passwordSalt = salt
    admin.passwordHash = passwordHash
    admin.tokenVersion = (admin.tokenVersion || 0) + 1
    await admin.save()

    await recordActivity({
      action: 'Admin password updated',
      detail: admin.email,
      category: 'auth',
      actor: admin.name,
    })

    const session = issueSessionPayload(admin)
    return res.json({
      ok: true,
      message: 'Password updated successfully.',
      token: session.token,
    })
  } catch (err) {
    return next(err)
  }
}
