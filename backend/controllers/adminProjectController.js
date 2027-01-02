import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import { PERMISSIONS, hasPermission } from '../config/rbac.js'
import Project from '../models/Project.js'
import { recordActivity } from '../utils/activity.js'

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function normalizeArrayInput(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

function normalizeGalleryInput(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

function normalizeProjectType(value, isClientWork) {
  const raw = String(value || '').trim().toLowerCase()
  if (raw === 'internal' || raw === 'internal product') return 'Internal'
  if (raw === 'concept' || raw === 'concept project') return 'Concept'
  if (raw === 'client' || raw === 'client work') return 'Client'
  return isClientWork === false ? 'Internal' : 'Client'
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function serializeAdminProject(p) {
  const desktopImage = p.desktopImage || p.coverImage || ''
  const technologies = Array.isArray(p.technologies) && p.technologies.length
    ? p.technologies
    : Array.isArray(p.tags)
      ? p.tags
      : []

  return {
    id: String(p._id),
    _id: String(p._id),
    slug: p.slug || toSlug(p.title),
    title: p.title,
    clientName: p.clientName || p.title,
    category: p.category || 'Websites',
    industry: p.industry || '',
    projectType: normalizeProjectType(p.projectType, p.isClientWork),
    status: p.status || 'published',
    completionDate: p.completionDate || '',
    year: p.year || (p.completionDate ? String(p.completionDate).slice(0, 4) : String(new Date().getFullYear())),
    coverImage: desktopImage,
    desktopImage,
    mobileImage: p.mobileImage || '',
    gallery: Array.isArray(p.gallery) ? p.gallery.filter(Boolean) : [],
    shortDescription: p.shortDescription || p.workSummary || '',
    fullDescription: p.fullDescription || p.workSummary || '',
    challenge: p.challenge || p.goal || '',
    solution: p.solution || p.workSummary || '',
    goal: p.goal || p.challenge || '',
    workSummary: p.workSummary || p.fullDescription || '',
    result: p.result || '',
    deliverables: Array.isArray(p.deliverables) ? p.deliverables : [],
    technologies,
    tags: technologies,
    seoTitle: p.seoTitle || '',
    seoDescription: p.seoDescription || '',
    live: p.live || '',
    featured: Boolean(p.featured),
    showInHeroSlider: Boolean(p.showInHeroSlider),
    isClientWork: normalizeProjectType(p.projectType, p.isClientWork) === 'Client',
    order: typeof p.order === 'number' ? p.order : 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt || p.createdAt,
  }
}

export async function listAdminProjects(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const search = String(req.query.search || '').trim()
    const category = String(req.query.category || '').trim()
    const industry = String(req.query.industry || '').trim()
    const status = String(req.query.status || '').trim().toLowerCase()
    const projectType = String(req.query.projectType || '').trim()
    const sortKey = String(req.query.sort || 'order').trim().toLowerCase()
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit || '10'), 10) || 10))

    const filter = {}
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i')
      filter.$or = [{ title: rx }, { clientName: rx }, { industry: rx }, { slug: rx }]
    }
    if (category && category !== 'all') filter.category = category
    if (industry && industry !== 'all') filter.industry = industry

    if (projectType && projectType !== 'all') {
      const norm = projectType.toLowerCase()
      if (norm === 'client') {
        filter.$and = [
          ...(filter.$and || []),
          { $or: [{ projectType: 'Client' }, { projectType: 'Client Work' }] },
        ]
      } else if (norm === 'internal') {
        filter.$and = [
          ...(filter.$and || []),
          { $or: [{ projectType: 'Internal' }, { projectType: 'Internal Product' }] },
        ]
      } else {
        filter.projectType = projectType
      }
    }

    if (status && status !== 'all') {
      if (status === 'published') {
        filter.$and = [
          ...(filter.$and || []),
          { $or: [{ status: 'published' }, { status: { $exists: false } }] },
        ]
      } else if (['draft', 'archived'].includes(status)) {
        filter.status = status
      }
    }

    let sortObj = { order: 1, createdAt: -1 }
    if (sortKey === 'newest') sortObj = { createdAt: -1 }
    else if (sortKey === 'oldest') sortObj = { createdAt: 1 }

    const [
      totalFiltered,
      items,
      totalAll,
      publishedCount,
      draftCount,
      archivedCount,
      featuredCount,
      industriesRaw,
      categoriesRaw,
    ] = await Promise.all([
      Project.countDocuments(filter),
      Project.find(filter)
        .sort(sortObj)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Project.countDocuments(),
      Project.countDocuments({ $or: [{ status: 'published' }, { status: { $exists: false } }] }),
      Project.countDocuments({ status: 'draft' }),
      Project.countDocuments({ status: 'archived' }),
      Project.countDocuments({ featured: true }),
      Project.distinct('industry'),
      Project.distinct('category'),
    ])

    const totalPages = Math.max(1, Math.ceil(totalFiltered / limit))

    return res.json({
      ok: true,
      stats: {
        total: totalAll,
        published: publishedCount,
        draft: draftCount,
        archived: archivedCount,
        featured: featuredCount,
      },
      facets: {
        industries: industriesRaw.filter((v) => typeof v === 'string' && v.trim()).sort(),
        categories: categoriesRaw.filter((v) => typeof v === 'string' && v.trim()).sort(),
        projectTypes: ['Client', 'Internal', 'Concept'],
      },
      pagination: {
        page: Math.min(page, totalPages),
        limit,
        totalItems: totalFiltered,
        totalPages,
      },
      projects: items.map(serializeAdminProject),
    })
  } catch (err) {
    return next(err)
  }
}

export async function createAdminProject(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const title = String(body.title || '').trim()
    if (title.length < 2) {
      return res.status(400).json({ ok: false, error: 'Project name is required.' })
    }

    const desktopImage = String(body.desktopImage || body.coverImage || '').trim()
    const mobileImage = String(body.mobileImage || '').trim()
    const gallery = normalizeGalleryInput(body.gallery)
    const technologies = normalizeArrayInput(body.technologies ?? body.tags)
    const completionDate = String(body.completionDate || '').trim()
    const year = completionDate
      ? completionDate.slice(0, 4)
      : String(body.year || new Date().getFullYear()).trim()

    const count = await Project.countDocuments()
    const canPublish = hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_PUBLISH)
    const canFeature = hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_FEATURE)
    const canArchive = hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_ARCHIVE)
    const rawStatus = String(body.status || (canPublish ? 'published' : 'draft')).trim().toLowerCase()
    if (!canPublish && rawStatus === 'published') {
      return res.status(403).json({
        ok: false,
        error: 'Your role does not have permission to publish projects.',
      })
    }
    if (!canArchive && rawStatus === 'archived') {
      return res.status(403).json({
        ok: false,
        error: 'Only Super Admin can archive projects.',
      })
    }
    const status = ['published', 'draft', 'archived'].includes(rawStatus)
      ? rawStatus
      : canPublish
        ? 'published'
        : 'draft'
    const projectType = normalizeProjectType(body.projectType)

    const baseSlug = toSlug(body.slug || title)
    const slugExists = await Project.findOne({ slug: baseSlug }).lean()
    const slug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug

    const shortDescription = String(body.shortDescription || '').trim()
    const fullDescription = String(body.fullDescription || body.workSummary || shortDescription).trim()
    const challenge = String(body.challenge || body.goal || '').trim()
    const solution = String(body.solution || '').trim()

    const created = await Project.create({
      slug,
      title,
      clientName: String(body.clientName || title).trim(),
      spineTitle: title,
      category: String(body.category || 'Websites').trim(),
      industry: String(body.industry || '').trim(),
      projectType,
      status,
      completionDate,
      year,
      coverImage: desktopImage,
      desktopImage,
      mobileImage,
      gallery,
      shortDescription,
      fullDescription,
      challenge,
      solution,
      goal: challenge || shortDescription,
      workSummary: fullDescription || shortDescription,
      result: String(body.result || '').trim(),
      deliverables: normalizeArrayInput(body.deliverables),
      technologies,
      tags: technologies,
      seoTitle: String(body.seoTitle || '').trim(),
      seoDescription: String(body.seoDescription || '').trim(),
      live: String(body.live || '').trim(),
      featured: canFeature ? Boolean(body.featured) : false,
      showInHeroSlider: canFeature ? Boolean(body.showInHeroSlider) : false,
      isClientWork: projectType === 'Client',
      order: Number.isFinite(Number(body.order)) && body.order !== '' ? Number(body.order) : count,
    })

    await recordActivity({
      action: 'New project added',
      detail: `${created.title} (${created.status})`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, project: serializeAdminProject(created) })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminProject(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid project ID.' })
    }

    const body = req.body ?? {}
    const update = {}

    if (body.title !== undefined) {
      const title = String(body.title).trim()
      if (title.length < 2) {
        return res.status(400).json({ ok: false, error: 'Project name is required.' })
      }
      update.title = title
      update.spineTitle = title
    }
    if (body.clientName !== undefined) update.clientName = String(body.clientName).trim()
    if (body.slug !== undefined && String(body.slug).trim()) update.slug = toSlug(body.slug)
    if (body.category !== undefined) update.category = String(body.category).trim()
    if (body.industry !== undefined) update.industry = String(body.industry).trim()
    if (body.projectType !== undefined) {
      update.projectType = normalizeProjectType(body.projectType)
      update.isClientWork = update.projectType === 'Client'
    }
    if (body.status !== undefined) {
      const st = String(body.status).trim().toLowerCase()
      if (!['published', 'draft', 'archived'].includes(st)) {
        return res.status(400).json({ ok: false, error: 'Invalid publication status.' })
      }
      if (st === 'published' && !hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_PUBLISH)) {
        return res.status(403).json({
          ok: false,
          error: 'Your role does not have permission to publish projects.',
        })
      }
      if (st === 'archived' && !hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_ARCHIVE)) {
        return res.status(403).json({
          ok: false,
          error: 'Only Super Admin can archive projects.',
        })
      }
      update.status = st
      if (st === 'archived') {
        update.featured = false
        update.showInHeroSlider = false
      }
    }
    if (body.completionDate !== undefined) {
      const cd = String(body.completionDate).trim()
      update.completionDate = cd
      if (cd.length >= 4) update.year = cd.slice(0, 4)
    } else if (body.year !== undefined) {
      update.year = String(body.year).trim()
    }
    if (body.desktopImage !== undefined || body.coverImage !== undefined) {
      const desktop = String(body.desktopImage ?? body.coverImage ?? '').trim()
      update.desktopImage = desktop
      update.coverImage = desktop
    }
    if (body.mobileImage !== undefined) update.mobileImage = String(body.mobileImage).trim()
    if (body.gallery !== undefined) update.gallery = normalizeGalleryInput(body.gallery)
    if (body.shortDescription !== undefined) update.shortDescription = String(body.shortDescription).trim()
    if (body.fullDescription !== undefined) {
      const full = String(body.fullDescription).trim()
      update.fullDescription = full
      update.workSummary = full
    }
    if (body.challenge !== undefined) {
      const ch = String(body.challenge).trim()
      update.challenge = ch
      update.goal = ch
    }
    if (body.solution !== undefined) update.solution = String(body.solution).trim()
    if (body.result !== undefined) update.result = String(body.result).trim()
    if (body.seoTitle !== undefined) update.seoTitle = String(body.seoTitle).trim()
    if (body.seoDescription !== undefined) update.seoDescription = String(body.seoDescription).trim()
    if (body.live !== undefined) update.live = String(body.live).trim()
    if (body.featured !== undefined || body.showInHeroSlider !== undefined) {
      if (!hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_FEATURE)) {
        return res.status(403).json({
          ok: false,
          error: 'Only Super Admin or Co-Founder can manage homepage featured and hero slider projects.',
        })
      }
      if (body.featured !== undefined) update.featured = Boolean(body.featured)
      if (body.showInHeroSlider !== undefined) update.showInHeroSlider = Boolean(body.showInHeroSlider)
    }
    if (body.order !== undefined && Number.isFinite(Number(body.order))) {
      if (!hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_REORDER)) {
        return res.status(403).json({
          ok: false,
          error: 'Only Super Admin or Co-Founder can change project ordering.',
        })
      }
      update.order = Number(body.order)
    }
    if (body.deliverables !== undefined) update.deliverables = normalizeArrayInput(body.deliverables)
    if (body.technologies !== undefined || body.tags !== undefined) {
      const tech = normalizeArrayInput(body.technologies ?? body.tags)
      update.technologies = tech
      update.tags = tech
    }

    const updated = await Project.findByIdAndUpdate(
      id,
      { $set: update },
      { returnDocument: 'after' },
    ).lean()

    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Project not found.' })
    }

    await recordActivity({
      action: 'Project updated',
      detail: `${updated.title}${update.status ? ` · ${update.status}` : ''}`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, project: serializeAdminProject(updated) })
  } catch (err) {
    return next(err)
  }
}

export async function reorderAdminProjects(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const orderedIds = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds.filter((id) => mongoose.isValidObjectId(id))
      : []

    if (orderedIds.length === 0) {
      return res.status(400).json({ ok: false, error: 'orderedIds array is required.' })
    }

    const ops = orderedIds.map((id, idx) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { order: idx } },
      },
    }))

    await Project.bulkWrite(ops)

    await recordActivity({
      action: 'Projects display order updated',
      detail: `Reordered ${orderedIds.length} projects`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, count: orderedIds.length })
  } catch (err) {
    return next(err)
  }
}

export async function duplicateAdminProject(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid project ID.' })
    }

    const source = await Project.findById(id).lean()
    if (!source) {
      return res.status(404).json({ ok: false, error: 'Project not found.' })
    }

    const count = await Project.countDocuments()
    const copyTitle = `${source.title} (Draft Copy)`
    const copySlug = `${toSlug(source.slug || source.title)}-copy-${Date.now().toString().slice(-4)}`

    const { _id, createdAt, updatedAt, __v, ...rest } = source
    void _id
    void createdAt
    void updatedAt
    void __v

    const duplicated = await Project.create({
      ...rest,
      title: copyTitle,
      spineTitle: copyTitle,
      slug: copySlug,
      status: 'draft',
      featured: false,
      showInHeroSlider: false,
      order: count,
    })

    await recordActivity({
      action: 'Project duplicated as draft',
      detail: duplicated.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, project: serializeAdminProject(duplicated) })
  } catch (err) {
    return next(err)
  }
}

export async function bulkUpdateAdminProjects(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.filter((id) => mongoose.isValidObjectId(id))
      : []
    const action = String(req.body?.action || '').trim().toLowerCase()

    if (ids.length === 0) {
      return res.status(400).json({ ok: false, error: 'Select at least one valid project.' })
    }
    if (!['publish', 'draft', 'archive'].includes(action)) {
      return res.status(400).json({ ok: false, error: 'Unsupported bulk action.' })
    }
    if (action === 'archive' && !hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_ARCHIVE)) {
      return res.status(403).json({
        ok: false,
        error: 'Only Super Admin can archive projects via bulk actions.',
      })
    }
    if (action === 'publish' && !hasPermission(req.admin?.role, PERMISSIONS.PROJECTS_PUBLISH)) {
      return res.status(403).json({
        ok: false,
        error: 'Your role does not have permission to publish projects.',
      })
    }

    const update =
      action === 'publish'
        ? { status: 'published' }
        : action === 'archive'
          ? { status: 'archived', featured: false, showInHeroSlider: false }
          : { status: 'draft' }

    const result = await Project.updateMany({ _id: { $in: ids } }, { $set: update })

    await recordActivity({
      action: `Bulk project ${action}`,
      detail: `${result.modifiedCount || ids.length} project(s) updated`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({
      ok: true,
      action,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    })
  } catch (err) {
    return next(err)
  }
}

export async function deleteAdminProject(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid project ID.' })
    }

    const deleted = await Project.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Project not found.' })
    }

    await recordActivity({
      action: 'Project deleted',
      detail: deleted.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}
