import { verifyAuthToken } from '../utils/security.js'

export function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const [scheme, token] = header.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ ok: false, error: 'Authentication required.' })
  }

  const payload = verifyAuthToken(token)
  if (!payload || payload.role !== 'admin') {
    return res.status(401).json({ ok: false, error: 'Session expired or invalid. Please sign in again.' })
  }

  req.admin = {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  }
  return next()
}
