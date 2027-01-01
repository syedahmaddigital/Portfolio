import mongoose from 'mongoose'
import { deleteImageFromCloudinary, uploadImageToCloudinary } from '../config/cloudinary.js'
import { isDbConnected } from '../config/db.js'
import BlogPost from '../models/BlogPost.js'
import MediaAsset from '../models/MediaAsset.js'
import Project from '../models/Project.js'
import SiteConfig from '../models/SiteConfig.js'
import TeamMember from '../models/TeamMember.js'
import { recordActivity } from '../utils/activity.js'

async function collectImageUsageMap() {
  const usageMap = new Map()
  const addUsage = (url, label) => {
    if (!url || typeof url !== 'string') return
    const key = url.trim()
    if (!key) return
    const arr = usageMap.get(key) || []
    if (!arr.includes(label)) arr.push(label)
    usageMap.set(key, arr)
  }

  const [projects, team, blogs, siteConfig] = await Promise.all([
    Project.find().select('title coverImage desktopImage mobileImage gallery').lean(),
    TeamMember.find().select('fullName photo').lean(),
    BlogPost.find().select('title coverImage ogImage').lean(),
    SiteConfig.findOne({ key: 'main' }).select('settings.logo settings.favicon').lean(),
  ])

  projects.forEach((p) => {
    addUsage(p.coverImage, `Project Cover: ${p.title}`)
    addUsage(p.desktopImage, `Project Desktop: ${p.title}`)
    addUsage(p.mobileImage, `Project Mobile: ${p.title}`)
    ;(p.gallery || []).forEach((g) => addUsage(g, `Project Gallery: ${p.title}`))
  })

  team.forEach((m) => {
    addUsage(m.photo, `Team Profile: ${m.fullName}`)
  })

  blogs.forEach((b) => {
    addUsage(b.coverImage, `Blog Featured Image: ${b.title}`)
    addUsage(b.ogImage, `Blog OG Image: ${b.title}`)
  })

  if (siteConfig?.settings) {
    addUsage(siteConfig.settings.logo, 'Website Logo')
    addUsage(siteConfig.settings.favicon, 'Website Favicon')
  }

  return usageMap
}

function serializeMedia(doc, usageMap) {
  const usages = usageMap ? usageMap.get(doc.url) || [] : []
  return {
    id: String(doc._id),
    publicId: doc.publicId,
    url: doc.url,
    originalName: doc.originalName || doc.publicId.split('/').pop() || 'image',
    folder: doc.folder || 'syed-ahmad-digital',
    format: doc.format || 'webp',
    width: doc.width || 0,
    height: doc.height || 0,
    bytes: doc.bytes || 0,
    altText: doc.altText || '',
    uploadedBy: doc.uploadedBy || 'Admin',
    usages,
    inUse: usages.length > 0,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt || doc.createdAt,
  }
}

export async function listAdminMedia(_req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const [assets, usageMap] = await Promise.all([
      MediaAsset.find().sort({ createdAt: -1 }).limit(200).lean(),
      collectImageUsageMap(),
    ])

    const items = assets.map((doc) => serializeMedia(doc, usageMap))
    const totalBytes = items.reduce((sum, i) => sum + (i.bytes || 0), 0)
    const inUseCount = items.filter((i) => i.inUse).length

    return res.json({
      ok: true,
      stats: {
        total: items.length,
        inUse: inUseCount,
        unused: items.length - inUseCount,
        totalBytes,
      },
      media: items,
    })
  } catch (err) {
    return next(err)
  }
}

export async function uploadMediaAsset(req, res) {
  try {
    const file = String(req.body?.file || '').trim()
    const folder = String(req.body?.folder || '').trim() || 'syed-ahmad-digital'
    const originalName = String(req.body?.originalName || '').trim().slice(0, 140)
    const altText = String(req.body?.altText || '').trim().slice(0, 220)

    if (!file || !file.startsWith('data:image/')) {
      return res.status(400).json({ ok: false, error: 'Please select a valid image file.' })
    }

    const uploaded = await uploadImageToCloudinary(file, { folder, format: 'webp' })

    let savedDoc = null
    if (isDbConnected()) {
      savedDoc = await MediaAsset.create({
        publicId: uploaded.publicId,
        url: uploaded.url,
        originalName: originalName || uploaded.publicId.split('/').pop() || 'image.webp',
        folder,
        format: uploaded.format || 'webp',
        width: uploaded.width || 0,
        height: uploaded.height || 0,
        bytes: uploaded.bytes || 0,
        altText,
        uploadedBy: req.admin?.name || 'Admin',
      })

      await recordActivity({
        action: 'Media image uploaded',
        detail: savedDoc.originalName,
        category: 'media',
        actor: req.admin?.name || 'Admin',
      })
    }

    return res.status(201).json({
      ok: true,
      media: savedDoc
        ? serializeMedia(savedDoc.toObject(), new Map())
        : { ...uploaded, altText, usages: [], inUse: false },
    })
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message || 'Image upload failed.' })
  }
}

export async function updateMediaAsset(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid media ID.' })
    }

    const update = {}
    if (req.body?.altText !== undefined) {
      update.altText = String(req.body.altText).trim().slice(0, 220)
    }
    if (req.body?.originalName !== undefined) {
      update.originalName = String(req.body.originalName).trim().slice(0, 140)
    }

    const [updated, usageMap] = await Promise.all([
      MediaAsset.findByIdAndUpdate(id, { $set: update }, { returnDocument: 'after' }).lean(),
      collectImageUsageMap(),
    ])

    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Media asset not found.' })
    }

    return res.json({ ok: true, media: serializeMedia(updated, usageMap) })
  } catch (err) {
    return next(err)
  }
}

export async function replaceMediaAsset(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid media ID.' })
    }

    const existing = await MediaAsset.findById(id)
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Media asset not found.' })
    }

    const file = String(req.body?.file || '').trim()
    if (!file || !file.startsWith('data:image/')) {
      return res.status(400).json({ ok: false, error: 'Please select a valid replacement image.' })
    }

    const oldUrl = existing.url
    const oldPublicId = existing.publicId
    const uploaded = await uploadImageToCloudinary(file, { folder: existing.folder, format: 'webp' })

    existing.url = uploaded.url
    existing.publicId = uploaded.publicId
    existing.width = uploaded.width || 0
    existing.height = uploaded.height || 0
    existing.bytes = uploaded.bytes || 0
    existing.format = uploaded.format || 'webp'
    if (req.body?.originalName) {
      existing.originalName = String(req.body.originalName).trim().slice(0, 140)
    }
    await existing.save()

    // Automatically propagate replacement URL across every entity using the old URL
    await Promise.all([
      Project.updateMany({ coverImage: oldUrl }, { $set: { coverImage: uploaded.url } }),
      Project.updateMany({ desktopImage: oldUrl }, { $set: { desktopImage: uploaded.url } }),
      Project.updateMany({ mobileImage: oldUrl }, { $set: { mobileImage: uploaded.url } }),
      Project.updateMany({ gallery: oldUrl }, { $set: { 'gallery.$[el]': uploaded.url } }, { arrayFilters: [{ el: oldUrl }] }),
      TeamMember.updateMany({ photo: oldUrl }, { $set: { photo: uploaded.url } }),
      BlogPost.updateMany({ coverImage: oldUrl }, { $set: { coverImage: uploaded.url } }),
      BlogPost.updateMany({ ogImage: oldUrl }, { $set: { ogImage: uploaded.url } }),
      SiteConfig.updateMany({ 'settings.logo': oldUrl }, { $set: { 'settings.logo': uploaded.url } }),
      SiteConfig.updateMany({ 'settings.favicon': oldUrl }, { $set: { 'settings.favicon': uploaded.url } }),
      deleteImageFromCloudinary(oldPublicId),
    ])

    await recordActivity({
      action: 'Media image replaced across site',
      detail: existing.originalName,
      category: 'media',
      actor: req.admin?.name || 'Admin',
    })

    const usageMap = await collectImageUsageMap()
    return res.json({ ok: true, media: serializeMedia(existing.toObject(), usageMap) })
  } catch (err) {
    return next(err)
  }
}

export async function deleteMediaAsset(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid media ID.' })
    }

    const asset = await MediaAsset.findById(id).lean()
    if (!asset) {
      return res.status(404).json({ ok: false, error: 'Media asset not found.' })
    }

    const usageMap = await collectImageUsageMap()
    const usages = usageMap.get(asset.url) || []
    const force = req.query.force === '1' || req.query.force === 'true'

    if (usages.length > 0 && !force) {
      return res.status(409).json({
        ok: false,
        inUse: true,
        usages,
        error: `This image is currently used in ${usages.length} place(s) on your website.`,
      })
    }

    await Promise.all([
      MediaAsset.findByIdAndDelete(id),
      deleteImageFromCloudinary(asset.publicId),
    ])

    await recordActivity({
      action: 'Media image deleted',
      detail: asset.originalName || asset.publicId,
      category: 'media',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}

