import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import Project from '../models/Project.js'
import { serializeAdminProject } from './adminProjectController.js'

const PUBLISHED_FILTER = {
  $or: [{ status: 'published' }, { status: { $exists: false } }],
}

function toCategorySlug(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function serializePublicProject(doc) {
  const base = serializeAdminProject(doc)
  const catSlug = toCategorySlug(base.category)
  const categories = new Set([catSlug].filter(Boolean))
  if (catSlug === 'e-commerce' || /e-commerce|ecommerce/i.test(base.industry)) {
    categories.add('e-commerce')
  }
  if (/full[- ]stack/i.test(base.category) || /full[- ]stack/i.test(base.industry)) {
    categories.add('full-stack-applications')
  }
  if (/website/i.test(base.category)) {
    categories.add('websites')
  }

  return {
    ...base,
    categories: Array.from(categories),
    techStack: base.technologies,
    features: base.deliverables,
    servicePreset: doc.servicePreset || 'Website Development',
    businessPreset: doc.businessPreset || base.industry || '',
  }
}

export async function getAllProjects(_req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) {
      return res.json([])
    }
    const projects = await Project.find(PUBLISHED_FILTER)
      .sort({ order: 1, createdAt: -1 })
      .lean()
    return res.json(projects.map(serializePublicProject))
  } catch (err) {
    return next(err)
  }
}

export async function getProjectBySlug(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { slug } = req.params
    const slugQuery = mongoose.isValidObjectId(slug)
      ? { $or: [{ slug }, { _id: slug }] }
      : { slug }

    const project = await Project.findOne({
      $and: [PUBLISHED_FILTER, slugQuery],
    }).lean()

    if (!project) {
      return res.status(404).json({ ok: false, error: 'Project not found.' })
    }

    return res.json(serializePublicProject(project))
  } catch (err) {
    return next(err)
  }
}
