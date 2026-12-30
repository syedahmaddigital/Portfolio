import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import Message from '../models/Message.js'
import Project from '../models/Project.js'

export async function getAdminOverview(_req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        ok: false,
        error: 'Database is currently offline.',
      })
    }

    const [messages, messagesCount, projectsCount] = await Promise.all([
      Message.find().sort({ createdAt: -1 }).limit(25).lean(),
      Message.countDocuments(),
      Project.countDocuments(),
    ])

    return res.json({
      ok: true,
      stats: {
        messagesCount,
        projectsCount,
      },
      messages: messages.map((m) => ({
        id: String(m._id),
        name: m.name,
        email: m.email,
        phone: m.phone || '',
        company: m.company || m.businessName || '',
        service: m.service || '',
        industry: m.industry || m.businessType || '',
        budget: m.budget || '',
        message: m.message,
        createdAt: m.createdAt,
      })),
    })
  } catch (err) {
    return next(err)
  }
}

export async function deleteAdminMessage(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid inquiry ID.' })
    }

    const deleted = await Message.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Inquiry not found.' })
    }

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}
