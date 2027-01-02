import mongoose from 'mongoose'
import { getDbInfo, isDbConnected } from '../config/db.js'
import { env } from '../config/env.js'
import {
  ACCOUNT_STATUSES,
  PERMISSIONS,
  ROLES,
  hasPermission,
  isValidAccountStatus,
} from '../config/rbac.js'
import { isProtectedSuperAdminDoc, resolveVerifiedRole } from '../middleware/authMiddleware.js'
import ActivityLog from '../models/ActivityLog.js'
import Admin from '../models/Admin.js'
import BlogPost from '../models/BlogPost.js'
import LoginHistory from '../models/LoginHistory.js'
import MediaAsset from '../models/MediaAsset.js'
import Message from '../models/Message.js'
import Project from '../models/Project.js'
import ServiceCategory from '../models/ServiceCategory.js'
import ServiceItem from '../models/ServiceItem.js'
import SiteConfig from '../models/SiteConfig.js'
import TeamMember from '../models/TeamMember.js'
import { recordActivity } from '../utils/activity.js'
import {
  buildOtpAuthUri,
  generateBackupCodes,
  generateTotpSecret,
  hashCode,
  hashPassword,
  signAuthToken,
  verifyPassword,
  verifyTotpCode,
} from '../utils/security.js'
import { serializeSessionAdmin } from './authController.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const DEFAULT_SECURITY_SETTINGS = {
  require2FAForCoFounders: false,
  allowInvitations: true,
  defaultInviteRole: ROLES.TEAM_MEMBER,
  defaultInviteStatus: ACCOUNT_STATUSES.ACTIVE,
  sessionMaxHours: 24,
}

function serializeDirectoryUser(a, inviterMap) {
  const role = resolveVerifiedRole(a) || ROLES.TEAM_MEMBER
  const fullName = a.fullName || a.name || 'Dashboard User'
  const accountStatus =
    a.accountStatus ||
    (a.active === false ? ACCOUNT_STATUSES.DISABLED : ACCOUNT_STATUSES.ACTIVE)
  const sessionVersion =
    typeof a.sessionVersion === 'number'
      ? a.sessionVersion
      : typeof a.tokenVersion === 'number'
        ? a.tokenVersion
        : 0
  const inviterId = a.invitedBy ? String(a.invitedBy) : null

  return {
    id: String(a._id),
    fullName,
    name: fullName,
    email: a.email,
    role,
    accountStatus,
    profileImage: a.profileImage || '',
    invitedBy: inviterId ? inviterMap.get(inviterId) || inviterId : null,
    emailVerified: Boolean(a.emailVerified),
    twoFactorEnabled: Boolean(a.twoFactorEnabled),
    sessionVersion,
    isVerifiedOwner: Boolean(a.isVerifiedOwner) || String(a._id) === env.verifiedOwnerAdminId,
    isProtectedSuperAdmin: isProtectedSuperAdminDoc(a),
    lastLoginAt: a.lastLoginAt || null,
    passwordChangedAt: a.passwordChangedAt || null,
    createdAt: a.createdAt || null,
    updatedAt: a.updatedAt || null,
  }
}

function serializeLimitedDirectoryUser(a) {
  const role = resolveVerifiedRole(a) || ROLES.TEAM_MEMBER
  const fullName = a.fullName || a.name || 'Dashboard User'
  const accountStatus =
    a.accountStatus ||
    (a.active === false ? ACCOUNT_STATUSES.DISABLED : ACCOUNT_STATUSES.ACTIVE)

  return {
    id: String(a._id),
    fullName,
    name: fullName,
    role,
    accountStatus,
    profileImage: a.profileImage || '',
    isProtectedSuperAdmin: isProtectedSuperAdminDoc(a),
    limited: true,
  }
}

export async function getSecurityOverview(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const role = req.admin.role
    const canReadUsersFull = hasPermission(role, PERMISSIONS.USERS_READ)
    const canReadUsersLimited = hasPermission(role, PERMISSIONS.USERS_READ_LIMITED)
    const canReadAllAudit = hasPermission(role, PERMISSIONS.SECURITY_AUDIT_LOGS)
    const canReadOwnHistory = hasPermission(role, PERMISSIONS.SECURITY_OWN_HISTORY)
    const canManageGlobal = hasPermission(role, PERMISSIONS.SECURITY_MANAGE_GLOBAL)
    const canViewDbStatus = hasPermission(role, PERMISSIONS.DB_STATUS)
    const canExportBackups = hasPermission(role, PERMISSIONS.BACKUPS_EXPORT)

    const loginHistoryQuery = canReadAllAudit
      ? {}
      : { $or: [{ adminId: req.admin.id }, { email: req.admin.email }] }

    const activityLogQuery = canReadAllAudit
      ? {}
      : {
          $or: [
            { actor: req.admin.fullName || req.admin.name || '' },
            { actor: req.admin.email || '' },
          ],
        }

    const [currentAdminDoc, admins, history, activities, siteConfigDoc, counts] = await Promise.all([
      Admin.findById(req.admin.id).lean(),
      canReadUsersFull || canReadUsersLimited
        ? Admin.find().sort({ createdAt: 1 }).lean()
        : Promise.resolve([]),
      canReadAllAudit || canReadOwnHistory
        ? LoginHistory.find(loginHistoryQuery).sort({ createdAt: -1 }).limit(30).lean()
        : Promise.resolve([]),
      canReadAllAudit || canReadOwnHistory
        ? ActivityLog.find(activityLogQuery).sort({ createdAt: -1 }).limit(25).lean()
        : Promise.resolve([]),
      canManageGlobal ? SiteConfig.findOne({ key: 'main' }).select('security').lean() : Promise.resolve(null),
      canExportBackups
        ? Promise.all([
            Project.countDocuments(),
            ServiceCategory.countDocuments(),
            ServiceItem.countDocuments(),
            TeamMember.countDocuments(),
            BlogPost.countDocuments(),
            Message.countDocuments(),
            MediaAsset.countDocuments(),
          ])
        : Promise.resolve(null),
    ])

    const inviterMap = new Map()
    admins.forEach((a) => {
      inviterMap.set(String(a._id), a.fullName || a.name || a.email)
    })

    const dbInfo = canViewDbStatus ? getDbInfo() : null

    return res.json({
      ok: true,
      currentAdmin: currentAdminDoc ? serializeSessionAdmin(currentAdminDoc) : null,
      directoryScope: canReadUsersFull ? 'full' : canReadUsersLimited ? 'limited' : 'none',
      auditScope: canReadAllAudit ? 'all' : canReadOwnHistory ? 'own' : 'none',
      admins: canReadUsersFull
        ? admins.map((a) => serializeDirectoryUser(a, inviterMap))
        : canReadUsersLimited
          ? admins.map(serializeLimitedDirectoryUser)
          : [],
      loginHistory: history.map((h) => ({
        id: String(h._id),
        email: h.email,
        status: h.status,
        ...(canReadAllAudit ? { ip: h.ip || '' } : {}),
        deviceLabel: h.deviceLabel || 'Web Browser',
        createdAt: h.createdAt,
      })),
      activityLogs: activities.map((a) => ({
        id: String(a._id),
        action: a.action,
        detail: a.detail || '',
        category: a.category || 'general',
        actor: a.actor || 'System',
        createdAt: a.createdAt,
      })),
      dbStatus: dbInfo
        ? {
            connected: dbInfo.connected,
            state: dbInfo.state,
            database: dbInfo.database,
          }
        : null,
      securitySettings: canManageGlobal
        ? { ...DEFAULT_SECURITY_SETTINGS, ...(siteConfigDoc?.security || {}) }
        : null,
      backupSummary: counts
        ? {
            projects: counts[0],
            serviceCategories: counts[1],
            services: counts[2],
            teamMembers: counts[3],
            blogs: counts[4],
            inquiries: counts[5],
            mediaAssets: counts[6],
          }
        : null,
    })
  } catch (err) {
    return next(err)
  }
}

export async function setupAdmin2FA(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    // Self-only: operates strictly on req.admin.id
    const admin = await Admin.findById(req.admin.id).select('+twoFactorSecret')
    if (!admin) return res.status(404).json({ ok: false, error: 'Account not found.' })

    const secret = generateTotpSecret()
    admin.twoFactorSecret = secret
    await admin.save()

    const otpauthUri = buildOtpAuthUri({ secret, email: admin.email })
    return res.json({ ok: true, secret, otpauthUri })
  } catch (err) {
    return next(err)
  }
}

export async function enableAdmin2FA(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const code = String(req.body?.code || '').trim()
    const admin = await Admin.findById(req.admin.id).select('+twoFactorSecret +twoFactorBackupCodes')
    if (!admin || !admin.twoFactorSecret) {
      return res.status(400).json({ ok: false, error: 'Start 2FA setup first before verifying.' })
    }
    if (!verifyTotpCode(admin.twoFactorSecret, code, 1)) {
      return res.status(400).json({ ok: false, error: 'Invalid 6-digit authenticator code.' })
    }

    const plainBackupCodes = generateBackupCodes(6)
    admin.twoFactorEnabled = true
    admin.twoFactorBackupCodes = plainBackupCodes.map(hashCode)
    await admin.save()

    await recordActivity({
      action: 'Two-factor authentication enabled',
      detail: admin.email,
      category: 'auth',
      actor: admin.fullName || admin.name,
    })

    return res.json({
      ok: true,
      twoFactorEnabled: true,
      backupCodes: plainBackupCodes,
    })
  } catch (err) {
    return next(err)
  }
}

export async function disableAdmin2FA(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const currentPassword = String(req.body?.currentPassword || '')
    const admin = await Admin.findById(req.admin.id).select(
      '+passwordHash +passwordSalt +twoFactorSecret +twoFactorBackupCodes',
    )
    if (!admin || !verifyPassword(currentPassword, admin.passwordSalt, admin.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Current password is incorrect.' })
    }

    admin.twoFactorEnabled = false
    admin.twoFactorSecret = ''
    admin.twoFactorBackupCodes = []
    await admin.save()

    await recordActivity({
      action: 'Two-factor authentication disabled',
      detail: admin.email,
      category: 'auth',
      actor: admin.fullName || admin.name,
    })

    return res.json({ ok: true, twoFactorEnabled: false })
  } catch (err) {
    return next(err)
  }
}

export async function logoutAllDevices(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const keepCurrent = req.body?.keepCurrent !== false
    // Self-only session revocation
    const admin = await Admin.findById(req.admin.id)
    if (!admin) return res.status(404).json({ ok: false, error: 'Account not found.' })

    const nextVersion = (admin.sessionVersion ?? admin.tokenVersion ?? 0) + 1
    admin.sessionVersion = nextVersion
    admin.tokenVersion = nextVersion
    await admin.save()

    await recordActivity({
      action: 'Signed out all own devices',
      detail: admin.email,
      category: 'auth',
      actor: admin.fullName || admin.name,
    })

    const nextToken = keepCurrent
      ? signAuthToken({
          sub: String(admin._id),
          email: admin.email,
          sv: nextVersion,
          tv: nextVersion,
        })
      : ''

    return res.json({
      ok: true,
      token: nextToken,
      message: keepCurrent
        ? 'All other devices have been signed out.'
        : 'All sessions signed out. Please sign in again.',
    })
  } catch (err) {
    return next(err)
  }
}

// SUPER_ADMIN ONLY: Invite / create a new dashboard user (CO_FOUNDER or TEAM_MEMBER)
export async function createAdminUser(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const cfg = await SiteConfig.findOne({ key: 'main' }).select('security').lean()
    const secCfg = { ...DEFAULT_SECURITY_SETTINGS, ...(cfg?.security || {}) }
    if (secCfg.allowInvitations === false) {
      return res.status(403).json({
        ok: false,
        error: 'Dashboard invitations are currently disabled in Global Security Settings.',
      })
    }

    const fullName = String(req.body?.fullName || req.body?.name || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')
    const profileImage = String(req.body?.profileImage || '').trim().slice(0, 500)

    // Strictly restrict invited roles to CO_FOUNDER or TEAM_MEMBER (verified owner remains sole SUPER_ADMIN)
    const requestedRole = String(req.body?.role || secCfg.defaultInviteRole || ROLES.TEAM_MEMBER).trim()
    if (requestedRole === ROLES.SUPER_ADMIN) {
      return res.status(403).json({
        ok: false,
        error: 'Additional Super Admin accounts cannot be created via invitations. Choose CO_FOUNDER or TEAM_MEMBER.',
      })
    }
    const role = [ROLES.CO_FOUNDER, ROLES.TEAM_MEMBER].includes(requestedRole)
      ? requestedRole
      : null

    if (!role) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid dashboard role. Allowed roles: CO_FOUNDER or TEAM_MEMBER.',
      })
    }

    const requestedStatus = String(
      req.body?.accountStatus || secCfg.defaultInviteStatus || ACCOUNT_STATUSES.ACTIVE,
    ).trim()
    const accountStatus = isValidAccountStatus(requestedStatus)
      ? requestedStatus
      : ACCOUNT_STATUSES.ACTIVE

    if (fullName.length < 2 || !EMAIL_RE.test(email) || password.length < 8) {
      return res.status(400).json({
        ok: false,
        error: 'Full name, valid email, and password (at least 8 characters) are required.',
      })
    }

    const exists = await Admin.findOne({ email }).lean()
    if (exists) {
      return res.status(409).json({ ok: false, error: 'A dashboard user with this email already exists.' })
    }

    const { salt, passwordHash } = hashPassword(password)
    const created = await Admin.create({
      fullName,
      name: fullName,
      email,
      passwordSalt: salt,
      passwordHash,
      role,
      accountStatus,
      active: accountStatus === ACCOUNT_STATUSES.ACTIVE,
      profileImage,
      invitedBy: req.admin.id,
      emailVerified: Boolean(req.body?.emailVerified),
      passwordChangedAt: new Date(),
      sessionVersion: 0,
      tokenVersion: 0,
      isVerifiedOwner: false,
    })

    await recordActivity({
      action: 'Dashboard user invited',
      detail: `${created.email} (${created.role} · ${created.accountStatus})`,
      category: 'auth',
      actor: req.admin.fullName,
    })

    const inviterMap = new Map([[req.admin.id, req.admin.fullName]])
    return res.status(201).json({
      ok: true,
      user: serializeDirectoryUser(created.toObject(), inviterMap),
    })
  } catch (err) {
    return next(err)
  }
}

// SUPER_ADMIN ONLY + protectSuperAdminTarget middleware: Update role, accountStatus, or basic profile
export async function updateAdminUser(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (id === req.admin.id) {
      return res.status(403).json({
        ok: false,
        error: 'You cannot change your own role or account status here.',
      })
    }

    const existing = await Admin.findById(id)
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Dashboard user not found.' })
    }

    // Defense-in-depth Super Admin guard
    if (isProtectedSuperAdminDoc(existing)) {
      return res.status(403).json({
        ok: false,
        error: 'The Super Admin account is strictly protected and cannot be modified.',
      })
    }

    if (req.body?.role !== undefined) {
      if (req.body.role === ROLES.SUPER_ADMIN) {
        return res.status(403).json({
          ok: false,
          error: 'Promoting another user to SUPER_ADMIN is disabled to protect verified owner control.',
        })
      }
      if (![ROLES.CO_FOUNDER, ROLES.TEAM_MEMBER].includes(req.body.role)) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid role. Allowed roles: CO_FOUNDER or TEAM_MEMBER.',
        })
      }
      existing.role = req.body.role
    }

    if (req.body?.accountStatus !== undefined) {
      if (!isValidAccountStatus(req.body.accountStatus)) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid account status. Allowed: Pending, Active, Suspended, Disabled.',
        })
      }
      existing.accountStatus = req.body.accountStatus
      existing.active = req.body.accountStatus === ACCOUNT_STATUSES.ACTIVE
      // Immediately revoke active sessions whenever an account is Suspended or Disabled
      if (req.body.accountStatus !== ACCOUNT_STATUSES.ACTIVE) {
        const nextSv = (existing.sessionVersion ?? existing.tokenVersion ?? 0) + 1
        existing.sessionVersion = nextSv
        existing.tokenVersion = nextSv
      }
    }

    if (req.body?.fullName !== undefined) {
      const nextName = String(req.body.fullName).trim().slice(0, 100)
      if (nextName.length >= 2) {
        existing.fullName = nextName
        existing.name = nextName
      }
    }

    if (req.body?.emailVerified !== undefined) {
      existing.emailVerified = Boolean(req.body.emailVerified)
    }

    if (req.body?.profileImage !== undefined) {
      existing.profileImage = String(req.body.profileImage).trim().slice(0, 500)
    }

    await existing.save()

    await recordActivity({
      action: 'Dashboard user permissions updated',
      detail: `${existing.email} · ${existing.role} · ${existing.accountStatus}`,
      category: 'auth',
      actor: req.admin.fullName,
    })

    return res.json({
      ok: true,
      user: serializeDirectoryUser(existing.toObject(), new Map()),
    })
  } catch (err) {
    return next(err)
  }
}

// SUPER_ADMIN ONLY + protectSuperAdminTarget middleware: Revoke all active sessions of another user
export async function revokeAdminUserSessions(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    const target = await Admin.findById(id)
    if (!target) {
      return res.status(404).json({ ok: false, error: 'Dashboard user not found.' })
    }

    if (isProtectedSuperAdminDoc(target)) {
      return res.status(403).json({
        ok: false,
        error: 'Super Admin sessions cannot be revoked by user management endpoints.',
      })
    }

    const nextSv = (target.sessionVersion ?? target.tokenVersion ?? 0) + 1
    target.sessionVersion = nextSv
    target.tokenVersion = nextSv
    await target.save()

    await recordActivity({
      action: 'Revoked dashboard user sessions',
      detail: target.email,
      category: 'auth',
      actor: req.admin.fullName,
    })

    return res.json({
      ok: true,
      sessionVersion: nextSv,
      message: `All active sessions for ${target.email} have been revoked.`,
    })
  } catch (err) {
    return next(err)
  }
}

// SUPER_ADMIN ONLY + protectSuperAdminTarget middleware: Delete a non-Super-Admin dashboard user
export async function deleteAdminUser(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (id === req.admin.id) {
      return res.status(403).json({ ok: false, error: 'You cannot delete your own account.' })
    }

    const target = await Admin.findById(id).lean()
    if (!target) {
      return res.status(404).json({ ok: false, error: 'Dashboard user not found.' })
    }

    if (isProtectedSuperAdminDoc(target)) {
      return res.status(403).json({
        ok: false,
        error: 'The Super Admin account is strictly protected and cannot be deleted.',
      })
    }

    await Admin.findByIdAndDelete(id)

    await recordActivity({
      action: 'Dashboard user removed',
      detail: target.email,
      category: 'auth',
      actor: req.admin.fullName,
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}

// SUPER_ADMIN ONLY: Manage global security & invitation settings
export async function updateGlobalSecuritySettings(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const existing = await SiteConfig.findOne({ key: 'main' }).select('security').lean()
    const current = { ...DEFAULT_SECURITY_SETTINGS, ...(existing?.security || {}) }

    const nextSecurity = {
      require2FAForCoFounders:
        body.require2FAForCoFounders !== undefined
          ? Boolean(body.require2FAForCoFounders)
          : current.require2FAForCoFounders,
      allowInvitations:
        body.allowInvitations !== undefined
          ? Boolean(body.allowInvitations)
          : current.allowInvitations,
      defaultInviteRole: [ROLES.CO_FOUNDER, ROLES.TEAM_MEMBER].includes(body.defaultInviteRole)
        ? body.defaultInviteRole
        : current.defaultInviteRole,
      defaultInviteStatus: [ACCOUNT_STATUSES.PENDING, ACCOUNT_STATUSES.ACTIVE].includes(
        body.defaultInviteStatus,
      )
        ? body.defaultInviteStatus
        : current.defaultInviteStatus,
      sessionMaxHours:
        Number.isFinite(Number(body.sessionMaxHours)) &&
        Number(body.sessionMaxHours) >= 1 &&
        Number(body.sessionMaxHours) <= 168
          ? Math.round(Number(body.sessionMaxHours))
          : current.sessionMaxHours,
    }

    await SiteConfig.findOneAndUpdate(
      { key: 'main' },
      { $set: { key: 'main', security: nextSecurity } },
      { upsert: true, returnDocument: 'after' },
    )

    await recordActivity({
      action: 'Global security & invitation settings updated',
      detail: `Invitations: ${nextSecurity.allowInvitations ? 'Open' : 'Paused'} · Default: ${nextSecurity.defaultInviteRole}`,
      category: 'auth',
      actor: req.admin.fullName,
    })

    return res.json({ ok: true, securitySettings: nextSecurity })
  } catch (err) {
    return next(err)
  }
}

// CO_FOUNDER & SUPER_ADMIN (+ protectSuperAdminTarget):
// Edit ONLY basic profile info (fullName, profileImage) on TEAM_MEMBER accounts.
// Strictly rejects modifying SUPER_ADMIN, CO_FOUNDER, or any sensitive auth/role field.
export async function updateTeamMemberBasicProfile(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    const target = await Admin.findById(id)
    if (!target) {
      return res.status(404).json({ ok: false, error: 'Dashboard user not found.' })
    }

    if (isProtectedSuperAdminDoc(target)) {
      return res.status(403).json({
        ok: false,
        error: 'Super Admin account information cannot be modified by other users.',
      })
    }

    const targetRole = resolveVerifiedRole(target)
    if (targetRole !== ROLES.TEAM_MEMBER) {
      return res.status(403).json({
        ok: false,
        error: 'Co-Founders may only edit basic profile information of Team Member accounts.',
      })
    }

    const forbidden = [
      'role',
      'email',
      'password',
      'passwordHash',
      'accountStatus',
      'active',
      'sessionVersion',
      'tokenVersion',
      'twoFactorEnabled',
      'twoFactorSecret',
      'isVerifiedOwner',
    ]
    if (forbidden.some((k) => req.body?.[k] !== undefined)) {
      return res.status(403).json({
        ok: false,
        error: 'Only basic profile fields (fullName, profileImage) can be edited via this endpoint.',
      })
    }

    if (req.body?.fullName !== undefined) {
      const nextName = String(req.body.fullName).trim().slice(0, 100)
      if (nextName.length < 2) {
        return res.status(400).json({ ok: false, error: 'Full name must be at least 2 characters.' })
      }
      target.fullName = nextName
      target.name = nextName
    }

    if (req.body?.profileImage !== undefined) {
      target.profileImage = String(req.body.profileImage).trim().slice(0, 500)
    }

    await target.save()

    await recordActivity({
      action: 'Team Member basic profile updated',
      detail: `${target.fullName} (${target.email})`,
      category: 'auth',
      actor: req.admin.fullName,
    })

    return res.json({
      ok: true,
      user: serializeDirectoryUser(target.toObject(), new Map()),
    })
  } catch (err) {
    return next(err)
  }
}

// SUPER_ADMIN & CO_FOUNDER: Approved strictly non-destructive read-only database health check.
// Never exposes credentials, URIs, or executes destructive/arbitrary commands.
export async function runDatabaseHealthCheck(req, res, next) {
  try {
    const dbInfo = getDbInfo()
    if (!dbInfo.connected || !mongoose.connection.db) {
      return res.status(503).json({
        ok: false,
        health: {
          connected: false,
          state: 'offline',
          checkedAt: new Date().toISOString(),
        },
        error: 'Database is currently offline.',
      })
    }

    const startedAt = Date.now()
    await mongoose.connection.db.admin().ping()
    const latencyMs = Math.max(1, Date.now() - startedAt)

    const [projects, servicesPublished, servicesHidden, categories, team, blogs, inquiries, media] =
      await Promise.all([
        Project.countDocuments(),
        ServiceItem.countDocuments({ published: { $ne: false } }),
        ServiceItem.countDocuments({ published: false }),
        ServiceCategory.countDocuments(),
        TeamMember.countDocuments(),
        BlogPost.countDocuments(),
        Message.countDocuments(),
        MediaAsset.countDocuments(),
      ])

    await recordActivity({
      action: 'Database health check performed',
      detail: `Healthy (${latencyMs} ms)`,
      category: 'auth',
      actor: req.admin.fullName,
    })

    return res.json({
      ok: true,
      health: {
        status: 'healthy',
        connected: true,
        state: 'connected',
        database: dbInfo.database,
        latencyMs,
        checkedAt: new Date().toISOString(),
        collections: {
          projects,
          serviceCategories: categories,
          servicesPublished,
          servicesHidden,
          teamMembers: team,
          blogs,
          inquiries,
          mediaAssets: media,
        },
      },
    })
  } catch (err) {
    return next(err)
  }
}

export async function downloadDatabaseBackup(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const [
      siteConfig,
      projects,
      serviceCategories,
      services,
      teamMembers,
      blogs,
      inquiries,
      mediaAssets,
    ] = await Promise.all([
      SiteConfig.find().lean(),
      Project.find().sort({ order: 1 }).lean(),
      ServiceCategory.find().sort({ order: 1 }).lean(),
      ServiceItem.find().sort({ order: 1 }).lean(),
      TeamMember.find().sort({ order: 1 }).lean(),
      BlogPost.find().sort({ createdAt: -1 }).lean(),
      Message.find().sort({ createdAt: -1 }).lean(),
      MediaAsset.find().sort({ createdAt: -1 }).lean(),
    ])

    await recordActivity({
      action: 'Database backup exported',
      detail: `${projects.length} projects, ${services.length} services, ${inquiries.length} inquiries`,
      category: 'auth',
      actor: req.admin.fullName,
    })

    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: req.admin.email,
      version: '1.0',
      counts: {
        projects: projects.length,
        serviceCategories: serviceCategories.length,
        services: services.length,
        teamMembers: teamMembers.length,
        blogs: blogs.length,
        inquiries: inquiries.length,
        mediaAssets: mediaAssets.length,
      },
      data: {
        siteConfig,
        projects,
        serviceCategories,
        services,
        teamMembers,
        blogs,
        inquiries,
        mediaAssets,
      },
    }

    const stamp = new Date().toISOString().slice(0, 10)
    res.set('Content-Disposition', `attachment; filename="syed-ahmad-backup-${stamp}.json"`)
    res.set('Content-Type', 'application/json; charset=utf-8')
    return res.send(JSON.stringify(payload, null, 2))
  } catch (err) {
    return next(err)
  }
}
