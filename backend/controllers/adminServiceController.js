import mongoose from 'mongoose'
import { isDbConnected } from '../config/db.js'
import ServiceCategory from '../models/ServiceCategory.js'
import ServiceItem from '../models/ServiceItem.js'
import { recordActivity } from '../utils/activity.js'

function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function normalizeStringList(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|,/)
      .map((v) => v.trim())
      .filter(Boolean)
  }
  return []
}

function normalizeLinesList(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map((v) => v.trim())
      .filter(Boolean)
  }
  return []
}

function normalizeProblems(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => ({
      title: String(item?.title || '').trim(),
      detail: String(item?.detail || '').trim(),
    }))
    .filter((item) => item.title)
}

function normalizeFaqs(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => ({
      q: String(item?.q || '').trim(),
      a: String(item?.a || '').trim(),
    }))
    .filter((item) => item.q && item.a)
}

export function serializeServiceCategory(cat) {
  return {
    id: String(cat._id),
    slug: cat.slug,
    code: cat.code || '',
    title: cat.title,
    shortTitle: cat.shortTitle || cat.title,
    summary: cat.summary || '',
    icon: cat.icon || 'layers',
    contactService: cat.contactService || 'Website & Software Development',
    previewImage: cat.previewImage || '',
    previewType: cat.previewType || 'image',
    defaultDeliverables: Array.isArray(cat.defaultDeliverables) ? cat.defaultDeliverables : [],
    published: cat.published !== false,
    order: typeof cat.order === 'number' ? cat.order : 0,
    updatedAt: cat.updatedAt || cat.createdAt,
  }
}

export function serializeServiceItem(svc) {
  return {
    id: String(svc._id),
    slug: svc.slug,
    title: svc.title,
    description: svc.description || '',
    categoryId: svc.categoryId,
    categoryTitle: svc.categoryTitle || '',
    categoryCode: svc.categoryCode || '',
    icon: svc.icon || 'code',
    contactService: svc.contactService || '',
    deliverables: Array.isArray(svc.deliverables) ? svc.deliverables : [],
    featured: Boolean(svc.featured),
    published: svc.published !== false,
    reviewStatus: svc.reviewStatus || (svc.published !== false ? 'verified' : 'needs_review'),
    reviewNote: svc.reviewNote || '',
    order: typeof svc.order === 'number' ? svc.order : 0,
    hasDetailPage: Boolean(svc.hasDetailPage),
    detailSlug: svc.detailSlug || '',
    h1: svc.h1 || '',
    heroDescription: svc.heroDescription || '',
    overview: svc.overview || '',
    problemsSolved: Array.isArray(svc.problemsSolved) ? svc.problemsSolved : [],
    whatsIncluded: Array.isArray(svc.whatsIncluded) ? svc.whatsIncluded : [],
    tools: Array.isArray(svc.tools) ? svc.tools : [],
    faqs: Array.isArray(svc.faqs) ? svc.faqs : [],
    seoTitle: svc.seoTitle || '',
    seoDescription: svc.seoDescription || '',
    createdAt: svc.createdAt,
    updatedAt: svc.updatedAt || svc.createdAt,
  }
}

export async function listAdminServices(_req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const [categories, services] = await Promise.all([
      ServiceCategory.find().sort({ order: 1, createdAt: 1 }).lean(),
      ServiceItem.find().sort({ order: 1, createdAt: 1 }).lean(),
    ])

    const catOrderMap = new Map(categories.map((c, idx) => [c.slug, idx]))
    const sortedServices = [...services].sort((a, b) => {
      const ca = catOrderMap.get(a.categoryId) ?? 999
      const cb = catOrderMap.get(b.categoryId) ?? 999
      if (ca !== cb) return ca - cb
      return (a.order ?? 0) - (b.order ?? 0)
    })

    const publishedCount = services.filter((s) => s.published !== false).length
    const featuredCount = services.filter((s) => s.featured).length
    const detailCount = services.filter((s) => s.hasDetailPage).length

    return res.json({
      ok: true,
      stats: {
        totalCategories: categories.length,
        totalServices: services.length,
        publishedServices: publishedCount,
        hiddenServices: services.length - publishedCount,
        featuredServices: featuredCount,
        detailPagesCount: detailCount,
      },
      categories: categories.map(serializeServiceCategory),
      services: sortedServices.map(serializeServiceItem),
    })
  } catch (err) {
    return next(err)
  }
}

export async function createAdminService(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const title = String(body.title || '').trim()
    const categoryId = String(body.categoryId || '').trim().toLowerCase()
    if (title.length < 2) {
      return res.status(400).json({ ok: false, error: 'Service name is required.' })
    }
    if (!categoryId) {
      return res.status(400).json({ ok: false, error: 'Please select a category.' })
    }

    const category = await ServiceCategory.findOne({ slug: categoryId }).lean()
    if (!category) {
      return res.status(400).json({ ok: false, error: 'Selected category does not exist.' })
    }

    const baseSlug = toSlug(body.slug || title)
    const exists = await ServiceItem.findOne({ slug: baseSlug }).lean()
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
    const countInCat = await ServiceItem.countDocuments({ categoryId })
    const hasDetailPage = Boolean(body.hasDetailPage)

    const created = await ServiceItem.create({
      slug,
      title,
      description: String(body.description || '').trim(),
      categoryId: category.slug,
      categoryTitle: category.title,
      categoryCode: category.code || '',
      icon: String(body.icon || category.icon || 'code').trim(),
      contactService: String(body.contactService || category.contactService || '').trim(),
      deliverables: normalizeLinesList(body.deliverables),
      featured: Boolean(body.featured),
      published: body.published !== false,
      reviewStatus: body.published === false ? 'needs_review' : 'verified',
      reviewNote: String(body.reviewNote || '').trim(),
      order: Number.isFinite(Number(body.order)) && body.order !== '' ? Number(body.order) : countInCat,
      hasDetailPage,
      detailSlug: hasDetailPage ? toSlug(body.detailSlug || slug) : '',
      h1: String(body.h1 || '').trim(),
      heroDescription: String(body.heroDescription || '').trim(),
      overview: String(body.overview || '').trim(),
      problemsSolved: normalizeProblems(body.problemsSolved),
      whatsIncluded: normalizeLinesList(body.whatsIncluded),
      tools: normalizeStringList(body.tools),
      faqs: normalizeFaqs(body.faqs),
      seoTitle: String(body.seoTitle || '').trim(),
      seoDescription: String(body.seoDescription || '').trim(),
    })

    await recordActivity({
      action: 'Service added',
      detail: `${created.title} (${category.title})`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, service: serializeServiceItem(created) })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminService(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid service ID.' })
    }

    const existing = await ServiceItem.findById(id).lean()
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Service not found.' })
    }

    const body = req.body ?? {}
    const update = {}

    if (body.title !== undefined) {
      const title = String(body.title).trim()
      if (title.length < 2) {
        return res.status(400).json({ ok: false, error: 'Service name is required.' })
      }
      update.title = title
    }
    if (body.description !== undefined) update.description = String(body.description).trim()
    if (body.categoryId !== undefined) {
      const nextCatId = String(body.categoryId).trim().toLowerCase()
      const cat = await ServiceCategory.findOne({ slug: nextCatId }).lean()
      if (!cat) {
        return res.status(400).json({ ok: false, error: 'Selected category does not exist.' })
      }
      update.categoryId = cat.slug
      update.categoryTitle = cat.title
      update.categoryCode = cat.code || ''
      if (!body.contactService) update.contactService = cat.contactService
    }
    if (body.icon !== undefined) update.icon = String(body.icon).trim()
    if (body.contactService !== undefined) update.contactService = String(body.contactService).trim()
    if (body.deliverables !== undefined) update.deliverables = normalizeLinesList(body.deliverables)
    if (body.featured !== undefined) update.featured = Boolean(body.featured)
    if (body.published !== undefined) {
      update.published = Boolean(body.published)
      update.reviewStatus = update.published ? 'verified' : 'needs_review'
    }
    if (body.reviewNote !== undefined) update.reviewNote = String(body.reviewNote).trim()
    if (body.order !== undefined && Number.isFinite(Number(body.order))) {
      update.order = Number(body.order)
    }
    if (body.hasDetailPage !== undefined) {
      update.hasDetailPage = Boolean(body.hasDetailPage)
      if (update.hasDetailPage && !body.detailSlug && !existing.detailSlug) {
        update.detailSlug = existing.slug
      }
    }
    if (body.detailSlug !== undefined) update.detailSlug = toSlug(body.detailSlug)
    if (body.h1 !== undefined) update.h1 = String(body.h1).trim()
    if (body.heroDescription !== undefined) update.heroDescription = String(body.heroDescription).trim()
    if (body.overview !== undefined) update.overview = String(body.overview).trim()
    if (body.problemsSolved !== undefined) update.problemsSolved = normalizeProblems(body.problemsSolved)
    if (body.whatsIncluded !== undefined) update.whatsIncluded = normalizeLinesList(body.whatsIncluded)
    if (body.tools !== undefined) update.tools = normalizeStringList(body.tools)
    if (body.faqs !== undefined) update.faqs = normalizeFaqs(body.faqs)
    if (body.seoTitle !== undefined) update.seoTitle = String(body.seoTitle).trim()
    if (body.seoDescription !== undefined) update.seoDescription = String(body.seoDescription).trim()

    const updated = await ServiceItem.findByIdAndUpdate(
      id,
      { $set: update },
      { returnDocument: 'after' },
    ).lean()

    await recordActivity({
      action: 'Service updated',
      detail: updated.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, service: serializeServiceItem(updated) })
  } catch (err) {
    return next(err)
  }
}

export async function reorderAdminServices(req, res, next) {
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

    await ServiceItem.bulkWrite(
      orderedIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { order: idx } },
        },
      })),
    )

    await recordActivity({
      action: 'Services display order updated',
      detail: `Reordered ${orderedIds.length} service(s)`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, count: orderedIds.length })
  } catch (err) {
    return next(err)
  }
}

export async function deleteAdminService(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid service ID.' })
    }

    const deleted = await ServiceItem.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Service not found.' })
    }

    await recordActivity({
      action: 'Service deleted',
      detail: deleted.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}

/* ==================== SERVICE CATEGORIES ==================== */

export async function createAdminServiceCategory(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const title = String(body.title || '').trim()
    if (title.length < 2) {
      return res.status(400).json({ ok: false, error: 'Category title is required.' })
    }

    const baseSlug = toSlug(body.slug || title)
    const exists = await ServiceCategory.findOne({ slug: baseSlug }).lean()
    const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-3)}` : baseSlug
    const count = await ServiceCategory.countDocuments()
    const code = String(count + 1).padStart(2, '0')

    const created = await ServiceCategory.create({
      slug,
      code,
      title,
      shortTitle: String(body.shortTitle || title).trim().slice(0, 60),
      summary: String(body.summary || '').trim(),
      icon: String(body.icon || 'layers').trim(),
      contactService: String(body.contactService || 'Website & Software Development').trim(),
      previewType: ['image', 'automation', 'design', 'marketing'].includes(body.previewType)
        ? body.previewType
        : 'image',
      published: body.published !== false,
      order: count,
    })

    await recordActivity({
      action: 'Service category created',
      detail: created.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, category: serializeServiceCategory(created) })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminServiceCategory(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid category ID.' })
    }

    const body = req.body ?? {}
    const update = {}
    if (body.title !== undefined) {
      const title = String(body.title).trim()
      if (title.length < 2) {
        return res.status(400).json({ ok: false, error: 'Category title is required.' })
      }
      update.title = title
    }
    if (body.shortTitle !== undefined) update.shortTitle = String(body.shortTitle).trim()
    if (body.summary !== undefined) update.summary = String(body.summary).trim()
    if (body.icon !== undefined) update.icon = String(body.icon).trim()
    if (body.contactService !== undefined) update.contactService = String(body.contactService).trim()
    if (body.previewType !== undefined && ['image', 'automation', 'design', 'marketing'].includes(body.previewType)) {
      update.previewType = body.previewType
    }
    if (body.published !== undefined) update.published = Boolean(body.published)
    if (body.order !== undefined && Number.isFinite(Number(body.order))) {
      update.order = Number(body.order)
    }

    const updated = await ServiceCategory.findByIdAndUpdate(
      id,
      { $set: update },
      { returnDocument: 'after' },
    ).lean()

    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Category not found.' })
    }

    if (update.title) {
      await ServiceItem.updateMany(
        { categoryId: updated.slug },
        { $set: { categoryTitle: updated.title } },
      )
    }

    await recordActivity({
      action: 'Service category updated',
      detail: updated.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, category: serializeServiceCategory(updated) })
  } catch (err) {
    return next(err)
  }
}

export async function reorderAdminServiceCategories(req, res, next) {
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

    await ServiceCategory.bulkWrite(
      orderedIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { order: idx, code: String(idx + 1).padStart(2, '0') } },
        },
      })),
    )

    await recordActivity({
      action: 'Service categories reordered',
      detail: `Reordered ${orderedIds.length} categories`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, count: orderedIds.length })
  } catch (err) {
    return next(err)
  }
}

export async function deleteAdminServiceCategory(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid category ID.' })
    }

    const cat = await ServiceCategory.findById(id).lean()
    if (!cat) {
      return res.status(404).json({ ok: false, error: 'Category not found.' })
    }

    const attachedCount = await ServiceItem.countDocuments({ categoryId: cat.slug })
    if (attachedCount > 0) {
      return res.status(400).json({
        ok: false,
        error: `Cannot delete "${cat.title}" because ${attachedCount} service(s) belong to it. Move or remove them first.`,
      })
    }

    await ServiceCategory.findByIdAndDelete(id)
    await recordActivity({
      action: 'Service category deleted',
      detail: cat.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}
