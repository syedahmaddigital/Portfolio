import { isDbConnected } from '../config/db.js'
import Admin from '../models/Admin.js'
import { verifyAuthToken } from '../utils/security.js'

const VALID_ROLES = new Set(['super_admin', 'admin', 'editor', 'viewer'])

export function normalizeRole(role) {
  if (role === 'admin' || role === 'super_admin') return 'super_admin'
  if (role === 'editor') return 'editor'
  if (role === 'viewer') return 'viewer'
  return 'super_admin'
}

export async function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const [scheme, token] = header.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' })
  }

  const payload = verifyAuthToken(token)
  if (!payload || payload.type === '2fa_pending' || !VALID_ROLES.has(payload.role)) {
    return res.status(401).json({ ok: false, error: 'Session expired or invalid. Please sign in again.' })
  }

  if (isDbConnected()) {
    try {
      const admin = await Admin.findById(payload.sub)
        .select('name email role active tokenVersion twoFactorEnabled')
        .lean()
      if (!admin || admin.active === false) {
        return res.status(401).json({ ok: false, error: 'Admin account is inactive or removed.' })
      }
      const expectedVersion = typeof admin.tokenVersion === 'number' ? admin.tokenVersion : 0
      const tokenVersion = typeof payload.tv === 'number' ? payload.tv : 0
      if (tokenVersion !== expectedVersion) {
        return res.status(401).json({
          ok: false,
          error: 'Session was signed out from another device. Please sign in again.',
        })
      }
      req.admin = {
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: normalizeRole(admin.role),
        twoFactorEnabled: Boolean(admin.twoFactorEnabled),
      }
      return next()
    } catch {
      return res.status(503).json({ ok: false, error: 'Unable to verify session right now.' })
    }
  }

  req.admin = {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
    role: normalizeRole(payload.role),
  }
  return next()
}

export function requireRole(allowedRoles = ['super_admin']) {
  return (req, res, next) => {
    const role = normalizeRole(req.admin?.role)
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        ok: false,
        error: 'Your role does not have permission to perform this action.',
      })
    }
    return next()
  }
}
