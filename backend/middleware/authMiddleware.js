import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import { env } from '../config/env.js'
import {
  ACCOUNT_STATUSES,
  ROLES,
  getPermissionsForRole,
  hasAllPermissions,
  hasAnyPermission,
  isValidRole,
  normalizeRoleStrict,
} from '../config/rbac.js'
import Admin from '../models/Admin.js'
import { verifyAuthToken } from '../utils/security.js'

// Strict deny-by-default role resolver.
// During a rolling deploy, ONLY the verified owner ID (never guessed, never any other user)
// may transition cleanly from legacy 'admin'/'super_admin' to SUPER_ADMIN.
export function resolveVerifiedRole(doc) {
  if (!doc) return null
  const strict = normalizeRoleStrict(doc.role)
  if (strict) return strict
  const id = String(doc._id || doc.id || '')
  const email = String(doc.email || '').toLowerCase()
  if (
    env.verifiedOwnerAdminId &&
    id === env.verifiedOwnerAdminId &&
    email === env.verifiedOwnerEmail &&
    (doc.role === 'admin' || doc.role === 'super_admin')
  ) {
    return ROLES.SUPER_ADMIN
  }
  return null
}

// Strict deny-by-default role normalizer (never escalates unknown roles)
export function normalizeRole(role) {
  return normalizeRoleStrict(role)
}

export function isProtectedSuperAdminDoc(doc) {
  if (!doc) return false
  const id = String(doc._id || doc.id || '')
  return (
    doc.role === ROLES.SUPER_ADMIN ||
    Boolean(doc.isVerifiedOwner) ||
    (Boolean(env.verifiedOwnerAdminId) && id === env.verifiedOwnerAdminId)
  )
}

export async function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const [scheme, token] = header.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' })
  }

  const payload = verifyAuthToken(token)
  if (!payload || payload.type === '2fa_pending' || !payload.sub) {
    return res.status(401).json({ ok: false, error: 'Session expired or invalid. Please sign in again.' })
  }

  if (!isDbConnected()) {
    return res.status(503).json({
      ok: false,
      error: 'Database is currently offline. Unable to verify authorization.',
    })
  }

  if (!mongoose.isValidObjectId(payload.sub)) {
    return res.status(401).json({ ok: false, error: 'Invalid session identity.' })
  }

  try {
    // Always read live role, accountStatus, and sessionVersion from MongoDB.
    // Never trust role or permission claims submitted by the client or stale JWTs.
    const admin = await Admin.findById(payload.sub)
      .select(
        'fullName name email role accountStatus active profileImage emailVerified sessionVersion tokenVersion twoFactorEnabled isVerifiedOwner lastLoginAt passwordChangedAt',
      )
      .lean()

    if (!admin) {
      return res.status(401).json({ ok: false, error: 'Account no longer exists.' })
    }

    const accountStatus =
      admin.accountStatus ||
      (admin.active === false ? ACCOUNT_STATUSES.DISABLED : ACCOUNT_STATUSES.ACTIVE)

    if (accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
      const statusMessages = {
        [ACCOUNT_STATUSES.PENDING]: 'Your account is pending activation by a Super Admin.',
        [ACCOUNT_STATUSES.SUSPENDED]: 'Your account has been suspended. Contact the Super Admin.',
        [ACCOUNT_STATUSES.DISABLED]: 'Your account has been disabled.',
      }
      return res.status(403).json({
        ok: false,
        error: statusMessages[accountStatus] || 'Account is not active.',
      })
    }

    const verifiedRole = resolveVerifiedRole(admin)
    if (!verifiedRole) {
      return res.status(403).json({
        ok: false,
        error: 'Access denied: account does not hold a valid dashboard role.',
      })
    }

    const dbSessionVersion =
      typeof admin.sessionVersion === 'number'
        ? admin.sessionVersion
        : typeof admin.tokenVersion === 'number'
          ? admin.tokenVersion
          : 0
    const tokenSessionVersion =
      typeof payload.sv === 'number'
        ? payload.sv
        : typeof payload.tv === 'number'
          ? payload.tv
          : 0

    if (tokenSessionVersion !== dbSessionVersion) {
      return res.status(401).json({
        ok: false,
        error: 'Session has been revoked or signed out. Please sign in again.',
      })
    }

    req.admin = {
      id: String(admin._id),
      fullName: admin.fullName || admin.name || 'Dashboard User',
      name: admin.fullName || admin.name || 'Dashboard User',
      email: admin.email,
      role: verifiedRole,
      permissions: getPermissionsForRole(verifiedRole),
      accountStatus,
      profileImage: admin.profileImage || '',
      emailVerified: Boolean(admin.emailVerified),
      sessionVersion: dbSessionVersion,
      twoFactorEnabled: Boolean(admin.twoFactorEnabled),
      isVerifiedOwner: Boolean(admin.isVerifiedOwner) || String(admin._id) === env.verifiedOwnerAdminId,
      lastLoginAt: admin.lastLoginAt || null,
      passwordChangedAt: admin.passwordChangedAt || null,
    }

    return next()
  } catch {
    return res.status(503).json({ ok: false, error: 'Unable to verify session right now.' })
  }
}

// Deny-by-default permission middleware: requires ALL listed permissions
export function requirePermission(...permissions) {
  return (req, res, next) => {
    const role = normalizeRoleStrict(req.admin?.role)
    if (!role || !hasAllPermissions(role, permissions)) {
      return res.status(403).json({
        ok: false,
        error: 'Access denied. Your dashboard role does not have permission for this action.',
      })
    }
    return next()
  }
}

// Deny-by-default permission middleware: requires ANY of the listed permissions
export function requireAnyPermission(...permissions) {
  return (req, res, next) => {
    const role = normalizeRoleStrict(req.admin?.role)
    if (!role || !hasAnyPermission(role, permissions)) {
      return res.status(403).json({
        ok: false,
        error: 'Access denied. Your dashboard role does not have permission for this action.',
      })
    }
    return next()
  }
}

// Strict fixed-role middleware (deny-by-default)
export function requireRole(allowedRoles = [ROLES.SUPER_ADMIN]) {
  const validAllowed = Array.isArray(allowedRoles)
    ? allowedRoles.filter((r) => isValidRole(r))
    : []
  return (req, res, next) => {
    const role = normalizeRoleStrict(req.admin?.role)
    if (!role || validAllowed.length === 0 || !validAllowed.includes(role)) {
      return res.status(403).json({
        ok: false,
        error: 'Access denied. Your dashboard role does not permit this action.',
      })
    }
    return next()
  }
}

export const requireSuperAdmin = requireRole([ROLES.SUPER_ADMIN])

// Reusable Super Admin protection guard for any route targeting another user by :id.
// Prevents ANY user from modifying, demoting, suspending, disabling, deleting,
// resetting 2FA, or revoking sessions of a protected Super Admin account.
export async function protectSuperAdminTarget(req, res, next) {
  const { id } = req.params
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ ok: false, error: 'Invalid user ID.' })
  }

  try {
    const target = await Admin.findById(id)
      .select('fullName name email role accountStatus isVerifiedOwner sessionVersion tokenVersion')
      .lean()

    if (!target) {
      return res.status(404).json({ ok: false, error: 'Dashboard user not found.' })
    }

    if (isProtectedSuperAdminDoc(target)) {
      return res.status(403).json({
        ok: false,
        error: 'The Super Admin account is strictly protected and cannot be modified, suspended, deleted, or revoked via user management.',
      })
    }

    req.targetAdmin = target
    return next()
  } catch (err) {
    return next(err)
  }
}
