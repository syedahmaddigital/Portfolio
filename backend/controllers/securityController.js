import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import { normalizeRole } from '../middleware/authMiddleware.js'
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function getSecurityOverview(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const [
      currentAdmin,
      admins,
      history,
      counts,
    ] = await Promise.all([
      Admin.findById(req.admin.id).lean(),
      Admin.find().sort({ createdAt: 1 }).lean(),
      LoginHistory.find().sort({ createdAt: -1 }).limit(25).lean(),
      Promise.all([
        Project.countDocuments(),
        ServiceCategory.countDocuments(),
        ServiceItem.countDocuments(),
        TeamMember.countDocuments(),
        BlogPost.countDocuments(),
        Message.countDocuments(),
        MediaAsset.countDocuments(),
      ]),
    ])

    return res.json({
      ok: true,
      currentAdmin: currentAdmin
        ? {
            id: String(currentAdmin._id),
            name: currentAdmin.name,
            email: currentAdmin.email,
            role: normalizeRole(currentAdmin.role),
            twoFactorEnabled: Boolean(currentAdmin.twoFactorEnabled),
            tokenVersion: currentAdmin.tokenVersion || 0,
            lastLoginAt: currentAdmin.lastLoginAt,
          }
        : null,
      admins: admins.map((a) => ({
        id: String(a._id),
        name: a.name,
        email: a.email,
        role: normalizeRole(a.role),
        active: a.active !== false,
        twoFactorEnabled: Boolean(a.twoFactorEnabled),
        lastLoginAt: a.lastLoginAt,
        createdAt: a.createdAt,
      })),
      loginHistory: history.map((h) => ({
        id: String(h._id),
        email: h.email,
        status: h.status,
        ip: h.ip || '',
        deviceLabel: h.deviceLabel || 'Web Browser',
        createdAt: h.createdAt,
      })),
      backupSummary: {
        projects: counts[0],
        serviceCategories: counts[1],
        services: counts[2],
        teamMembers: counts[3],
        blogs: counts[4],
        inquiries: counts[5],
        mediaAssets: counts[6],
      },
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
    const admin = await Admin.findById(req.admin.id).select('+twoFactorSecret')
    if (!admin) return res.status(404).json({ ok: false, error: 'Admin account not found.' })

    const secret = generateTotpSecret()
    admin.twoFactorSecret = secret
    await admin.save()

    const otpauthUri = buildOtpAuthUri({ secret, email: admin.email })
    return res.json({
      ok: true,
      secret,
      otpauthUri,
    })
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
      actor: admin.name,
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
      actor: admin.name,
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
    const admin = await Admin.findById(req.admin.id)
    if (!admin) return res.status(404).json({ ok: false, error: 'Admin account not found.' })

    admin.tokenVersion = (admin.tokenVersion || 0) + 1
    await admin.save()

    await recordActivity({
      action: 'Signed out all devices',
      detail: admin.email,
      category: 'auth',
      actor: admin.name,
    })

    const nextToken = keepCurrent
      ? signAuthToken({
          sub: String(admin._id),
          email: admin.email,
          name: admin.name,
          role: normalizeRole(admin.role),
          tv: admin.tokenVersion,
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

export async function createAdminUser(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const name = String(req.body?.name || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')
    const role = ['super_admin', 'editor', 'viewer'].includes(req.body?.role)
      ? req.body.role
      : 'editor'

    if (name.length < 2 || !EMAIL_RE.test(email) || password.length < 8) {
      return res.status(400).json({
        ok: false,
        error: 'Name, valid email, and password (at least 8 characters) are required.',
      })
    }

    const exists = await Admin.findOne({ email }).lean()
    if (exists) {
      return res.status(409).json({ ok: false, error: 'An admin user with this email already exists.' })
    }

    const { salt, passwordHash } = hashPassword(password)
    const created = await Admin.create({
      name,
      email,
      passwordSalt: salt,
      passwordHash,
      role,
      active: true,
    })

    await recordActivity({
      action: 'Admin user created',
      detail: `${created.email} (${created.role})`,
      category: 'auth',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({
      ok: true,
      user: {
        id: String(created._id),
        name: created.name,
        email: created.email,
        role: created.role,
        active: true,
      },
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminUser(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid admin user ID.' })
    }
    if (id === req.admin.id && req.body?.active === false) {
      return res.status(400).json({ ok: false, error: 'You cannot deactivate your own active account.' })
    }

    const update = {}
    if (req.body?.role && ['super_admin', 'editor', 'viewer'].includes(req.body.role)) {
      update.role = req.body.role
    }
    if (req.body?.active !== undefined) {
      update.active = Boolean(req.body.active)
    }

    const updated = await Admin.findByIdAndUpdate(id, { $set: update }, { returnDocument: 'after' }).lean()
    if (!updated) return res.status(404).json({ ok: false, error: 'Admin user not found.' })

    await recordActivity({
      action: 'Admin permissions updated',
      detail: `${updated.email} · ${normalizeRole(updated.role)}`,
      category: 'auth',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({
      ok: true,
      user: {
        id: String(updated._id),
        name: updated.name,
        email: updated.email,
        role: normalizeRole(updated.role),
        active: updated.active !== false,
      },
    })
  } catch (err) {
    return next(err)
  }
}

export async function deleteAdminUser(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid admin user ID.' })
    }
    if (id === req.admin.id) {
      return res.status(400).json({ ok: false, error: 'You cannot delete your own account.' })
    }

    const deleted = await Admin.findByIdAndDelete(id)
    if (!deleted) return res.status(404).json({ ok: false, error: 'Admin user not found.' })

    await recordActivity({
      action: 'Admin user removed',
      detail: deleted.email,
      category: 'auth',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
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
      actor: req.admin?.name || 'Admin',
    })

    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: req.admin?.email || 'admin',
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

