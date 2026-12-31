import { isDbConnected } from '../config/db.js'
import ActivityLog from '../models/ActivityLog.js'

export async function recordActivity({
  action,
  detail = '',
  category = 'auth',
  actor = 'Admin',
}) {
  if (!isDbConnected() || !action) return
  try {
    await ActivityLog.create({ action, detail, category, actor })
  } catch (err) {
    console.warn('ActivityLog write skipped:', err.message)
  }
}
