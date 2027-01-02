import crypto from 'node:crypto'
import { isDbConnected } from '../config/db.js'
import { env } from '../config/env.js'
import {
  ACCOUNT_STATUSES,
  ROLES,
  getPermissionsForRole,
} from '../config/rbac.js'
import { resolveVerifiedRole } from '../middleware/authMiddleware.js'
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

export function serializeSessionAdmin(admin) {
  const role = resolveVerifiedRole(admin)
  const fullName = admin.fullName || admin.name || 'Dashboard User'
  const accountStatus =
    admin.accountStatus ||
    (admin.active === false ? ACCOUNT_STATUSES.DISABLED : ACCOUNT_STATUSES.ACTIVE)
  const sessionVersion =
    typeof admin.sessionVersion === 'number'
      ? admin.sessionVersion
      : typeof admin.tokenVersion === 'number'
        ? admin.tokenVersion
        : 0

  return {
    id: String(admin._id),
    fullName,
    name: fullName,
    email: admin.email,
    role,
    permissions: getPermissionsForRole(role),
    accountStatus,
    profileImage: admin.profileImage || '',
    emailVerified: Boolean(admin.emailVerified),
    twoFactorEnabled: Boolean(admin.twoFactorEnabled),
    sessionVersion,
    isVerifiedOwner: Boolean(admin.isVerifiedOwner) || String(admin._id) === env.verifiedOwnerAdminId,
    lastLoginAt: admin.lastLoginAt || null,
    passwordChangedAt: admin.passwordChangedAt || null,
    createdAt: admin.createdAt || null,
    updatedAt: admin.updatedAt || null,
  }
}

function issueSessionPayload(admin) {
  const serialized = serializeSessionAdmin(admin)
  const token = signAuthToken({
    sub: serialized.id,
    email: serialized.email,
    sv: serialized.sessionVersion,
    tv: serialized.sessionVersion,
  })
  return {
    token,
    admin: serialized,
  }
}

function getBlockedStatusMessage(status) {
  switch (status) {
    case ACCOUNT_STATUSES.PENDING:
      return 'Your account is pending approval by a Super Admin.'
    case ACCOUNT_STATUSES.SUSPENDED:
      return 'Your account is currently suspended. Contact the Super Admin.'
    case ACCOUNT_STATUSES.DISABLED:
      return 'Your account has been disabled.'
    default:
      return 'Your account is not active.'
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

    const admin = await Admin.findOne({ email }).select(
      '+passwordHash +passwordSalt +twoFactorSecret',
    )
    if (!admin || !verifyPassword(password, admin.passwordSalt, admin.passwordHash)) {
      await logLoginEvent({ adminId: admin?._id || null, email, status: 'failed', req })
      return res.status(401).json({
        ok: false,
        error: 'Invalid email or password.',
      })
    }

    const accountStatus =
      admin.accountStatus ||
      (admin.active === false ? ACCOUNT_STATUSES.DISABLED : ACCOUNT_STATUSES.ACTIVE)

    if (accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
      await logLoginEvent({ adminId: admin._id, email, status: 'failed', req })
      return res.status(403).json({
        ok: false,
        error: getBlockedStatusMessage(accountStatus),
      })
    }

    const verifiedRole = resolveVerifiedRole(admin)
    if (!verifiedRole) {
      await logLoginEvent({ adminId: admin._id, email, status: 'failed', req })
      return res.status(403).json({
        ok: false,
        error: 'Account does not have a valid dashboard role assigned.',
      })
    }

    // Upgrade verified owner's legacy role string cleanly on first login after rollout
    if (admin.role !== verifiedRole && verifiedRole === ROLES.SUPER_ADMIN) {
      admin.role = ROLES.SUPER_ADMIN
      admin.isVerifiedOwner = true
    }

    // Two-Factor Authentication step
    if (admin.twoFactorEnabled && admin.twoFactorSecret) {
      const tempToken = signAuthToken(
        {
          sub: String(admin._id),
          email: admin.email,
          type: '2fa_pending',
        },
        300,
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
        action: 'Dashboard user signed in',
        detail: `${admin.email} (${verifiedRole})`,
        category: 'auth',
        actor: admin.fullName || admin.name,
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
    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Account not found.' })
    }

    const accountStatus =
      admin.accountStatus ||
      (admin.active === false ? ACCOUNT_STATUSES.DISABLED : ACCOUNT_STATUSES.ACTIVE)
    const verified2faRole = resolveVerifiedRole(admin)
    if (accountStatus !== ACCOUNT_STATUSES.ACTIVE || !verified2faRole) {
      return res.status(403).json({ ok: false, error: getBlockedStatusMessage(accountStatus) })
    }
    if (admin.role !== verified2faRole && verified2faRole === ROLES.SUPER_ADMIN) {
      admin.role = ROLES.SUPER_ADMIN
      admin.isVerifiedOwner = true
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
        action: 'Dashboard user signed in (2FA verified)',
        detail: `${admin.email} (${admin.role})`,
        category: 'auth',
        actor: admin.fullName || admin.name,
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
    const accountStatus = admin?.accountStatus || ACCOUNT_STATUSES.ACTIVE
    if (admin && accountStatus === ACCOUNT_STATUSES.ACTIVE) {
      const resetCode = String(crypto.randomInt(100000, 999999))
      admin.resetCodeHash = hashCode(resetCode)
      admin.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000)
      await admin.save()

      await logLoginEvent({ adminId: admin._id, email: admin.email, status: 'reset_requested', req })
      console.info(`[Admin Password Reset] Email: ${admin.email} | 15-min Code: ${resetCode}`)
    }

    return res.json({
      ok: true,
      message:
        'If this active dashboard email exists, a 6-digit recovery code has been generated (valid for 15 minutes).',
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
    const accountStatus = admin?.accountStatus || ACCOUNT_STATUSES.ACTIVE
    if (
      !admin ||
      accountStatus !== ACCOUNT_STATUSES.ACTIVE ||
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
    const nextVersion = (admin.sessionVersion ?? admin.tokenVersion ?? 0) + 1
    admin.passwordSalt = salt
    admin.passwordHash = passwordHash
    admin.passwordChangedAt = new Date()
    admin.resetCodeHash = ''
    admin.resetCodeExpiresAt = null
    admin.sessionVersion = nextVersion
    admin.tokenVersion = nextVersion
    await admin.save()

    await Promise.all([
      logLoginEvent({ adminId: admin._id, email: admin.email, status: 'password_reset', req }),
      recordActivity({
        action: 'Password reset via recovery code',
        detail: admin.email,
        category: 'auth',
        actor: admin.fullName || admin.name,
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
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const admin = await Admin.findById(req.admin.id).lean()
    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Account not found.' })
    }
    return res.json({
      ok: true,
      db: 'connected',
      admin: serializeSessionAdmin(admin),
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

    // Users can ONLY change their own password via req.admin.id (never another user's password)
    const admin = await Admin.findById(req.admin.id).select('+passwordHash +passwordSalt')
    if (!admin || !verifyPassword(currentPassword, admin.passwordSalt, admin.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Current password is incorrect.' })
    }

    const { salt, passwordHash } = hashPassword(newPassword)
    const nextVersion = (admin.sessionVersion ?? admin.tokenVersion ?? 0) + 1
    admin.passwordSalt = salt
    admin.passwordHash = passwordHash
    admin.passwordChangedAt = new Date()
    admin.sessionVersion = nextVersion
    admin.tokenVersion = nextVersion
    await admin.save()

    await recordActivity({
      action: 'Account password updated',
      detail: admin.email,
      category: 'auth',
      actor: admin.fullName || admin.name,
    })

    const session = issueSessionPayload(admin)
    return res.json({
      ok: true,
      message: 'Password updated successfully.',
      token: session.token,
      admin: session.admin,
    })
  } catch (err) {
    return next(err)
  }
}

// Self-service My Account basic profile update (ALL 3 active roles: own fullName & profileImage ONLY)
export async function updateOwnProfile(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    // Explicitly reject privilege escalation attempts in payload
    const forbiddenFields = ['role', 'accountStatus', 'active', 'email', 'password', 'isVerifiedOwner', 'sessionVersion']
    if (forbiddenFields.some((f) => req.body?.[f] !== undefined)) {
      return res.status(403).json({
        ok: false,
        error: 'Only basic profile details (fullName, profileImage) can be updated via My Account.',
      })
    }

    const admin = await Admin.findById(req.admin.id)
    if (!admin) {
      return res.status(404).json({ ok: false, error: 'Account not found.' })
    }

    if (req.body?.fullName !== undefined) {
      const nextName = String(req.body.fullName).trim().slice(0, 100)
      if (nextName.length < 2) {
        return res.status(400).json({ ok: false, error: 'Full name must be at least 2 characters.' })
      }
      admin.fullName = nextName
      admin.name = nextName
    }

    if (req.body?.profileImage !== undefined) {
      admin.profileImage = String(req.body.profileImage).trim().slice(0, 500)
    }

    await admin.save()

    await recordActivity({
      action: 'Own profile updated',
      detail: admin.email,
      category: 'auth',
      actor: admin.fullName || admin.name,
    })

    return res.json({
      ok: true,
      admin: serializeSessionAdmin(admin.toObject()),
    })
  } catch (err) {
    return next(err)
  }
}
