import { isDbConnected } from '../config/db.js'
import Admin from '../models/Admin.js'
import { recordActivity } from '../utils/activity.js'
import { hashPassword, signAuthToken, verifyPassword } from '../utils/security.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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
        error: 'Database is currently offline. Check MONGO_URI in backend/.env.',
      })
    }

    const admin = await Admin.findOne({ email }).select('+passwordHash +passwordSalt')
    if (!admin || !verifyPassword(password, admin.passwordSalt, admin.passwordHash)) {
      return res.status(401).json({
        ok: false,
        error: 'Invalid email or password.',
      })
    }

    admin.lastLoginAt = new Date()
    await admin.save()

    await recordActivity({
      action: 'Admin signed in',
      detail: admin.email,
      category: 'auth',
      actor: admin.name,
    })

    const token = signAuthToken({
      sub: String(admin._id),
      email: admin.email,
      name: admin.name,
      role: admin.role,
    })

    return res.json({
      ok: true,
      token,
      admin: {
        id: String(admin._id),
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLoginAt: admin.lastLoginAt,
      },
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
        role: admin.role,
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
    await admin.save()

    await recordActivity({
      action: 'Admin password updated',
      detail: admin.email,
      category: 'auth',
      actor: admin.name,
    })

    return res.json({ ok: true, message: 'Password updated successfully.' })
  } catch (err) {
    return next(err)
  }
}
