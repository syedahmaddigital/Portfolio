import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import Project from '../models/Project.js'

export async function getAllProjects(_req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.json([])
    }
    const projects = await Project.find({
      $or: [{ status: 'published' }, { status: { $exists: false } }],
    })
      .sort({ order: 1, createdAt: -1 })
      .lean()
    return res.json(projects)
  } catch (err) {
    return next(err)
  }
}

export async function getProjectBySlug(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { slug } = req.params
    const query = mongoose.isValidObjectId(slug)
      ? { $or: [{ slug }, { _id: slug }] }
      : { slug }

    const project = await Project.findOne(query).lean()
    if (!project) {
      return res.status(404).json({ ok: false, error: 'Project not found.' })
    }

    return res.json(project)
  } catch (err) {
    return next(err)
  }
}
