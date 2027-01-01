import { isDbConnected } from '../config/db.js'
import TeamMember from '../models/TeamMember.js'
import { serializeTeamMember } from './adminController.js'

export async function getPublishedTeam(_req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) {
      return res.json([])
    }
    const members = await TeamMember.find({ published: { $ne: false } })
      .sort({ order: 1, createdAt: 1 })
      .lean()
    return res.json(members.map(serializeTeamMember))
  } catch (err) {
    return next(err)
  }
}
