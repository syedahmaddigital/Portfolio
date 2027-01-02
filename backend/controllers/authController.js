import crypto from 'node:crypto'
import { isDbConnected } from '../config/db.js'
import { env } from '../config/env.js'
import {
  ACCOUNT_STATUSES,
  ROLES,
  getPermissionsForRole,
  getRoleLabel,
} from '../config/rbac.js'
import { isProtectedSuperAdminDoc, resolveVerifiedRole } from '../middleware/authMiddleware.js'
import Admin from '../models/Admin.js'
import Invitation, { INVITATION_STATUSES } from '../models/Invitation.js'
import LoginHistory from '../models/LoginHistory.js'
import { recordActivity } from '../utils/activity.js'
import {
  buildActivationConfirmationEmail,
  buildPasswordResetEmail,
  sendTransactionalEmail,
} from '../utils/mailer.js'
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
      // Store only clean parsed browser/OS label; omit raw User-Agent fingerprinting header
      userAgent: '',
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

      const resetUrl = `${env.appUrl}/admin?reset=${encodeURIComponent(admin.email)}`
      const mailContent = buildPasswordResetEmail({
        fullName: admin.fullName || admin.name || admin.email,
        resetCode,
        resetUrl,
      })

      await Promise.all([
        sendTransactionalEmail({ to: admin.email, ...mailContent }),
        logLoginEvent({ adminId: admin._id, email: admin.email, status: 'reset_requested', req }),
        recordActivity({
          action: 'Password reset requested',
          detail: admin.email,
          category: 'auth',
          actor: admin.fullName || admin.name || admin.email,
        }),
      ])
    }

    return res.json({
      ok: true,
      message:
        'If this active dashboard email exists, a 6-digit recovery code has been emailed (valid for 15 minutes).',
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

// Public invitation validation (STRICTLY READ-ONLY — never activates accounts on GET)
export async function getInvitationDetails(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const rawToken = String(req.params?.token || '').trim()
    if (rawToken.length < 32) {
      return res.status(400).json({ ok: false, error: 'Invalid invitation link.' })
    }

    const inv = await Invitation.findOne({ tokenHash: hashCode(rawToken) }).lean()
    if (!inv) {
      return res.status(404).json({ ok: false, error: 'Invitation link is invalid, already used, or revoked.' })
    }
    if (inv.status === INVITATION_STATUSES.ACCEPTED) {
      return res.status(410).json({ ok: false, error: 'This invitation has already been accepted. Please sign in.' })
    }
    if (inv.status === INVITATION_STATUSES.REVOKED) {
      return res.status(410).json({ ok: false, error: 'This invitation has been revoked by the Super Admin.' })
    }
    if (inv.expiresAt && new Date(inv.expiresAt).getTime() < Date.now()) {
      return res.status(410).json({ ok: false, error: 'This invitation has expired. Ask the Super Admin to resend it.' })
    }

    // Verify linked pending account still exists and is eligible for activation
    const pendingUser = inv.userId
      ? await Admin.findById(inv.userId).lean()
      : await Admin.findOne({ email: inv.email }).lean()
    if (
      !pendingUser ||
      isProtectedSuperAdminDoc(pendingUser) ||
      pendingUser.accountStatus !== ACCOUNT_STATUSES.PENDING
    ) {
      return res.status(410).json({
        ok: false,
        error: 'This invitation is no longer valid for activation. Please sign in or contact the Super Admin.',
      })
    }

    return res.json({
      ok: true,
      invitation: {
        fullName: inv.fullName,
        email: inv.email,
        jobTitle: inv.jobTitle || '',
        role: inv.role,
        roleName: getRoleLabel(inv.role),
        welcomeMessage: inv.welcomeMessage || '',
        invitedByName: inv.invitedByName || 'Super Admin',
        expiresAt: inv.expiresAt,
      },
    })
  } catch (err) {
    return next(err)
  }
}

// Public invitation acceptance:
// Atomically invalidates token, hashes password, activates pending account,
// verifies email, sends confirmation email, and requires the employee to log in manually.
export async function acceptInvitation(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const rawToken = String(req.body?.token || '').trim()
    const password = String(req.body?.password || '')
    if (rawToken.length < 32 || password.length < 8) {
      return res.status(400).json({
        ok: false,
        error: 'Valid invitation token and password (at least 8 characters) are required.',
      })
    }

    const tokenHash = hashCode(rawToken)
    const now = new Date()

    // Pre-check linked pending account before atomically claiming the token
    const candidateInv = await Invitation.findOne({ tokenHash }).lean()
    if (!candidateInv) {
      return res.status(404).json({ ok: false, error: 'Invitation link is invalid, already used, or revoked.' })
    }
    if (
      candidateInv.status === INVITATION_STATUSES.ACCEPTED ||
      candidateInv.status === INVITATION_STATUSES.REVOKED
    ) {
      return res.status(410).json({ ok: false, error: 'This invitation is no longer active.' })
    }
    if (candidateInv.expiresAt && new Date(candidateInv.expiresAt).getTime() <= now.getTime()) {
      await Invitation.updateOne(
        { _id: candidateInv._id, status: INVITATION_STATUSES.PENDING },
        { $set: { status: INVITATION_STATUSES.EXPIRED, tokenHash: '' } },
      )
      return res.status(410).json({ ok: false, error: 'This invitation has expired.' })
    }

    if (![ROLES.CO_FOUNDER, ROLES.TEAM_MEMBER].includes(candidateInv.role)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized invitation role.' })
    }

    const pendingAccount = candidateInv.userId
      ? await Admin.findById(candidateInv.userId)
      : await Admin.findOne({ email: candidateInv.email })
    if (
      !pendingAccount ||
      isProtectedSuperAdminDoc(pendingAccount) ||
      pendingAccount.accountStatus !== ACCOUNT_STATUSES.PENDING
    ) {
      return res.status(409).json({
        ok: false,
        error: 'This pending account is no longer eligible for activation.',
      })
    }

    // Atomically invalidate the one-time token so concurrent or replay requests fail cleanly
    const claimedInv = await Invitation.findOneAndUpdate(
      {
        _id: candidateInv._id,
        tokenHash,
        status: { $in: [INVITATION_STATUSES.PENDING, INVITATION_STATUSES.DELIVERY_FAILED] },
        expiresAt: { $gt: now },
      },
      {
        $set: {
          status: INVITATION_STATUSES.ACCEPTED,
          acceptedAt: now,
          tokenHash: '',
        },
      },
      { returnDocument: 'after' },
    )

    if (!claimedInv) {
      return res.status(410).json({
        ok: false,
        error: 'This invitation has already been used or expired.',
      })
    }

    const { salt, passwordHash } = hashPassword(password)
    pendingAccount.passwordSalt = salt
    pendingAccount.passwordHash = passwordHash
    pendingAccount.role = claimedInv.role
    pendingAccount.accountStatus = ACCOUNT_STATUSES.ACTIVE
    pendingAccount.active = true
    pendingAccount.emailVerified = true
    pendingAccount.passwordChangedAt = now
    pendingAccount.sessionVersion = (pendingAccount.sessionVersion ?? 0) + 1
    pendingAccount.tokenVersion = pendingAccount.sessionVersion
    await pendingAccount.save()

    // Send branded activation confirmation email (never includes password)
    const confirmationEmail = buildActivationConfirmationEmail({
      fullName: pendingAccount.fullName || pendingAccount.name || pendingAccount.email,
      roleName: getRoleLabel(pendingAccount.role),
      loginUrl: `${env.appUrl}/admin`,
    })
    await sendTransactionalEmail({
      to: pendingAccount.email,
      ...confirmationEmail,
    })

    await recordActivity({
      action: 'Dashboard account activated via invitation',
      detail: `${pendingAccount.email} (${getRoleLabel(pendingAccount.role)})`,
      category: 'auth',
      actor: pendingAccount.fullName || pendingAccount.name,
    })

    // Intentionally do NOT auto-issue an auth token — employee must sign in with their new password
    return res.json({
      ok: true,
      activated: true,
      email: pendingAccount.email,
      message: 'Your account is now active. Please sign in with your email and new password.',
    })
  } catch (err) {
    return next(err)
  }
}
