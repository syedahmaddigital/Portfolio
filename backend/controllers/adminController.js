import mongoose from 'mongoose'
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../config/cloudinary.js'
import { getDbInfo, isDbConnected } from '../config/db.js'
import { PERMISSIONS, hasPermission } from '../config/rbac.js'
import ActivityLog from '../models/ActivityLog.js'
import BlogPost from '../models/BlogPost.js'
import Message from '../models/Message.js'
import Project from '../models/Project.js'
import ServiceItem from '../models/ServiceItem.js'
import TeamMember from '../models/TeamMember.js'
import { recordActivity } from '../utils/activity.js'

const PUBLISHED_SERVICES_COUNT = 87
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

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

const CRM_STATUSES = [
  'new',
  'contacted',
  'proposal_sent',
  'negotiation',
  'won',
  'lost',
  'spam',
  'archived',
]

function normalizeInquiryStatus(raw, isSpam = false) {
  if (isSpam) return 'spam'
  const val = String(raw || 'new').trim().toLowerCase()
  if (val === 'replied') return 'contacted'
  if (val === 'converted') return 'won'
  if (CRM_STATUSES.includes(val)) return val
  return 'new'
}

function serializeMessage(m) {
  const isSpam = Boolean(m.isSpam || m.status === 'spam')
  const status = normalizeInquiryStatus(m.status, isSpam)
  return {
    id: String(m._id),
    name: m.name,
    email: m.email,
    phone: m.phone || '',
    company: m.company || m.businessName || '',
    service: m.service || '',
    industry: m.industry || m.businessType || '',
    project: m.project || '',
    budget: m.budget || '',
    message: m.message,
    status,
    privateNotes: m.privateNotes || '',
    notesHistory: Array.isArray(m.notesHistory)
      ? m.notesHistory.map((n) => ({
          id: String(n._id),
          text: n.text,
          author: n.author || 'Admin',
          createdAt: n.createdAt,
        }))
      : [],
    followUpAt: m.followUpAt || null,
    followUpNote: m.followUpNote || '',
    isSpam,
    spamReason: m.spamReason || '',
    lastContactedAt: m.lastContactedAt || null,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt || m.createdAt,
  }
}

function serializeProject(p) {
  return {
    id: String(p._id),
    _id: String(p._id),
    slug: p.slug || toSlug(p.title),
    title: p.title,
    clientName: p.clientName || p.title,
    category: p.category || 'Websites',
    industry: p.industry || '',
    projectType: p.projectType || (p.isClientWork === false ? 'Internal Product' : 'Client Work'),
    year: p.year || String(new Date().getFullYear()),
    coverImage: p.coverImage || '',
    gallery: Array.isArray(p.gallery) ? p.gallery : [],
    shortDescription: p.shortDescription || p.workSummary || '',
    goal: p.goal || '',
    workSummary: p.workSummary || '',
    result: p.result || '',
    deliverables: Array.isArray(p.deliverables) ? p.deliverables : [],
    tags: Array.isArray(p.tags) ? p.tags : [],
    live: p.live || '',
    featured: Boolean(p.featured),
    isClientWork: p.isClientWork !== false,
    order: typeof p.order === 'number' ? p.order : 0,
    createdAt: p.createdAt,
  }
}

function normalizeMemberType(value, isFounder) {
  const raw = String(value || '').trim().toLowerCase()
  if (raw === 'founder') return 'Founder'
  if (raw === 'co-founder' || raw === 'cofounder' || raw === 'co founder') return 'Co-Founder'
  if (raw === 'specialist') return 'Specialist'
  if (raw === 'intern' || raw === 'internship') return 'Intern'
  if (raw === 'employee') return 'Employee'
  return isFounder ? 'Founder' : 'Employee'
}

export function serializeTeamMember(t) {
  const memberType = normalizeMemberType(t.memberType, t.isFounder)
  const skills =
    Array.isArray(t.skills) && t.skills.length
      ? t.skills
      : Array.isArray(t.expertise)
        ? t.expertise
        : []

  return {
    id: String(t._id),
    fullName: t.fullName,
    designation: t.designation,
    department: t.department || (memberType === 'Founder' ? 'Leadership' : ''),
    bio: t.bio || '',
    skills,
    expertise: skills,
    experience: t.experience || '',
    photo: t.photo || '',
    linkedin: t.linkedin || '',
    github: t.github || '',
    portfolioUrl: t.portfolioUrl || '',
    memberType,
    isFounder: memberType === 'Founder' || Boolean(t.isFounder),
    published: t.published !== false,
    order: typeof t.order === 'number' ? t.order : 0,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt || t.createdAt,
  }
}

function serializeBlogPost(b) {
  return {
    id: String(b._id),
    title: b.title,
    slug: b.slug,
    category: b.category || 'Web Development',
    excerpt: b.excerpt || '',
    content: b.content || '',
    coverImage: b.coverImage || '',
    ogImage: b.ogImage || '',
    authorName: b.authorName || 'Syed Ahmad Mohayyudin',
    readingTime: b.readingTime || '5 min read',
    seoTitle: b.seoTitle || '',
    seoDescription: b.seoDescription || '',
    canonicalUrl: b.canonicalUrl || '',
    status: b.status || 'draft',
    publishedAt: b.publishedAt,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  }
}

function serializeActivity(a) {
  return {
    id: String(a._id),
    action: a.action,
    detail: a.detail || '',
    category: a.category || 'auth',
    actor: a.actor || 'Admin',
    createdAt: a.createdAt,
  }
}

async function buildMonthlyInquiries(monthsBack = 6) {
  const now = new Date()
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (monthsBack - 1), 1))

  const rows = await Message.aggregate([
    { $match: { createdAt: { $gte: start }, isSpam: { $ne: true }, status: { $ne: 'spam' } } },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
        count: { $sum: 1 },
      },
    },
  ])

  const countsByKey = new Map(
    rows.map((r) => [`${r._id.year}-${String(r._id.month).padStart(2, '0')}`, r.count]),
  )

  const series = []
  for (let i = monthsBack - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    const year = d.getUTCFullYear()
    const monthIndex = d.getUTCMonth()
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}`
    series.push({
      key,
      label: MONTH_LABELS[monthIndex],
      year,
      count: countsByKey.get(key) || 0,
    })
  }
  return series
}

export async function getAdminOverview(req, res, next) {
  try {
    const dbInfo = getDbInfo()
    if (!dbInfo.connected) {
      return res.status(503).json({
        ok: false,
        error: 'Database is currently offline.',
      })
    }

    const role = req.admin?.role
    const canReadInquiries = hasPermission(role, PERMISSIONS.INQUIRIES_READ)
    const canReadProjects = hasPermission(role, PERMISSIONS.PROJECTS_READ)
    const canReadTeam = hasPermission(role, PERMISSIONS.TEAM_READ)
    const canReadServices = hasPermission(role, PERMISSIONS.SERVICES_READ)
    const canReadBlogs = hasPermission(role, PERMISSIONS.BLOGS_READ)
    const canViewAllAudit = hasPermission(role, PERMISSIONS.SECURITY_AUDIT_LOGS)
    const canViewOwnHistory = hasPermission(role, PERMISSIONS.SECURITY_OWN_HISTORY)
    const canViewDbStatus = hasPermission(role, PERMISSIONS.DB_STATUS)

    const activityFilter = canViewAllAudit
      ? {}
      : {
          $or: [
            { actor: req.admin?.fullName || req.admin?.name || '' },
            { actor: req.admin?.email || '' },
          ],
        }

    const [
      messages,
      messagesCount,
      newMessagesCount,
      convertedClientsCount,
      spamCount,
      projects,
      projectsCount,
      featuredCount,
      teamMembers,
      teamCount,
      liveServicesCount,
      blogs,
      blogsCount,
      publishedBlogsCount,
      recentActivities,
      monthlyInquiries,
    ] = await Promise.all([
      canReadInquiries ? Message.find().sort({ createdAt: -1 }).limit(200).lean() : Promise.resolve([]),
      canReadInquiries
        ? Message.countDocuments({ isSpam: { $ne: true }, status: { $ne: 'spam' } })
        : Promise.resolve(null),
      canReadInquiries
        ? Message.countDocuments({
            isSpam: { $ne: true },
            $or: [{ status: 'new' }, { status: { $exists: false } }],
          })
        : Promise.resolve(null),
      canReadInquiries
        ? Message.countDocuments({ status: { $in: ['won', 'converted'] } })
        : Promise.resolve(null),
      canReadInquiries
        ? Message.countDocuments({ $or: [{ isSpam: true }, { status: 'spam' }] })
        : Promise.resolve(null),
      canReadProjects ? Project.find().sort({ order: 1, createdAt: -1 }).lean() : Promise.resolve([]),
      canReadProjects ? Project.countDocuments() : Promise.resolve(null),
      canReadProjects ? Project.countDocuments({ featured: true }) : Promise.resolve(null),
      canReadTeam ? TeamMember.find().sort({ order: 1, createdAt: 1 }).lean() : Promise.resolve([]),
      canReadTeam ? TeamMember.countDocuments() : Promise.resolve(null),
      canReadServices
        ? ServiceItem.countDocuments({ published: { $ne: false } })
        : Promise.resolve(null),
      canReadBlogs ? BlogPost.find().sort({ updatedAt: -1 }).lean() : Promise.resolve([]),
      canReadBlogs ? BlogPost.countDocuments() : Promise.resolve(null),
      canReadBlogs ? BlogPost.countDocuments({ status: 'published' }) : Promise.resolve(null),
      canViewAllAudit || canViewOwnHistory
        ? ActivityLog.find(activityFilter).sort({ createdAt: -1 }).limit(12).lean()
        : Promise.resolve([]),
      canReadInquiries ? buildMonthlyInquiries(6) : Promise.resolve([]),
    ])

    const stats = {}
    if (canReadInquiries) {
      stats.messagesCount = messagesCount
      stats.newMessagesCount = newMessagesCount
      stats.convertedClientsCount = convertedClientsCount
      stats.spamCount = spamCount
    }
    if (canReadProjects) {
      stats.projectsCount = projectsCount
      stats.featuredCount = featuredCount
    }
    if (canReadTeam) {
      stats.teamCount = teamCount
    }
    if (canReadServices) {
      stats.servicesCount = liveServicesCount || PUBLISHED_SERVICES_COUNT
    }
    if (canReadBlogs) {
      stats.blogsCount = blogsCount
      stats.publishedBlogsCount = publishedBlogsCount
    }

    return res.json({
      ok: true,
      activityScope: canViewAllAudit ? 'all' : canViewOwnHistory ? 'own' : 'none',
      system: {
        ...(canViewDbStatus ? { db: dbInfo.state, database: dbInfo.database } : {}),
        cloudinary: isCloudinaryConfigured() ? 'configured' : 'not_configured',
      },
      stats,
      monthlyInquiries,
      messages: messages.map(serializeMessage),
      projects: projects.map(serializeProject),
      teamMembers: teamMembers.map(serializeTeamMember),
      blogs: blogs.map(serializeBlogPost),
      recentActivities: recentActivities.map(serializeActivity),
    })
  } catch (err) {
    return next(err)
  }
}

/* ==================== INQUIRIES ==================== */

export async function updateAdminMessageStatus(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid inquiry ID.' })
    }

    const body = req.body ?? {}
    const setUpdate = {}
    const pushUpdate = {}
    const pullUpdate = {}
    let activityAction = ''

    if (body.status !== undefined) {
      const raw = String(body.status || '').trim().toLowerCase()
      const normalized = raw === 'replied' ? 'contacted' : raw === 'converted' ? 'won' : raw
      if (!CRM_STATUSES.includes(normalized)) {
        return res.status(400).json({ ok: false, error: 'Invalid pipeline status value.' })
      }
      setUpdate.status = normalized
      setUpdate.isSpam = normalized === 'spam'
      if (normalized !== 'spam') setUpdate.spamReason = ''
      if (['contacted', 'proposal_sent', 'negotiation', 'won'].includes(normalized)) {
        setUpdate.lastContactedAt = new Date()
      }
      activityAction =
        normalized === 'won'
          ? 'Client marked as Won (Converted)'
          : normalized === 'spam'
            ? 'Inquiry flagged as Spam'
            : `Inquiry moved to ${normalized.replace('_', ' ')}`
    }

    if (body.isSpam !== undefined && body.status === undefined) {
      const spamFlag = Boolean(body.isSpam)
      setUpdate.isSpam = spamFlag
      setUpdate.status = spamFlag ? 'spam' : 'new'
      setUpdate.spamReason = spamFlag ? String(body.spamReason || 'Marked manually as spam') : ''
      activityAction = spamFlag ? 'Inquiry marked as Spam' : 'Inquiry restored from Spam'
    }

    if (body.privateNotes !== undefined) {
      setUpdate.privateNotes = String(body.privateNotes).trim().slice(0, 4000)
      if (!activityAction) activityAction = 'Private inquiry notes updated'
    }

    if (body.addNote !== undefined && String(body.addNote).trim()) {
      pushUpdate.notesHistory = {
        text: String(body.addNote).trim().slice(0, 1500),
        author: req.admin?.name || 'Admin',
        createdAt: new Date(),
      }
      if (!activityAction) activityAction = 'Added private note to inquiry'
    }

    if (body.deleteNoteId !== undefined && mongoose.isValidObjectId(body.deleteNoteId)) {
      if (!hasPermission(req.admin?.role, PERMISSIONS.INQUIRIES_DELETE)) {
        return res.status(403).json({
          ok: false,
          error: 'Only Super Admin can permanently delete inquiry notes.',
        })
      }
      pullUpdate.notesHistory = { _id: body.deleteNoteId }
    }

    if (body.followUpAt !== undefined) {
      if (!body.followUpAt) {
        setUpdate.followUpAt = null
        setUpdate.followUpNote = ''
        if (!activityAction) activityAction = 'Follow-up reminder cleared'
      } else {
        const parsed = new Date(body.followUpAt)
        if (Number.isNaN(parsed.getTime())) {
          return res.status(400).json({ ok: false, error: 'Invalid follow-up reminder date.' })
        }
        setUpdate.followUpAt = parsed
        if (!activityAction) activityAction = 'Follow-up reminder scheduled'
      }
    }

    if (body.followUpNote !== undefined) {
      setUpdate.followUpNote = String(body.followUpNote).trim().slice(0, 300)
    }

    const updateDoc = {}
    if (Object.keys(setUpdate).length) updateDoc.$set = setUpdate
    if (Object.keys(pushUpdate).length) updateDoc.$push = pushUpdate
    if (Object.keys(pullUpdate).length) updateDoc.$pull = pullUpdate

    if (!Object.keys(updateDoc).length) {
      return res.status(400).json({ ok: false, error: 'No valid update fields supplied.' })
    }

    const updated = await Message.findByIdAndUpdate(id, updateDoc, {
      returnDocument: 'after',
    }).lean()

    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Inquiry not found.' })
    }

    if (activityAction) {
      await recordActivity({
        action: activityAction,
        detail: `${updated.name} (${updated.email})`,
        category: 'inquiry',
        actor: req.admin?.name || 'Admin',
      })
    }

    return res.json({ ok: true, message: serializeMessage(updated) })
  } catch (err) {
    return next(err)
  }
}

export async function clearSpamMessages(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const result = await Message.deleteMany({
      $or: [{ isSpam: true }, { status: 'spam' }],
    })

    await recordActivity({
      action: 'Cleared spam inquiries',
      detail: `${result.deletedCount || 0} spam message(s) removed`,
      category: 'inquiry',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedCount: result.deletedCount || 0 })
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

    await recordActivity({
      action: 'Inquiry deleted',
      detail: `${deleted.name} (${deleted.email})`,
      category: 'inquiry',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}

/* ==================== PROJECTS ==================== */

export async function createAdminProject(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const title = String(body.title || '').trim()
    if (title.length < 2) {
      return res.status(400).json({ ok: false, error: 'Project title is required.' })
    }

    const coverImage = String(body.coverImage || '').trim()
    const count = await Project.countDocuments()

    const created = await Project.create({
      slug: toSlug(body.slug || title),
      title,
      clientName: String(body.clientName || title).trim(),
      spineTitle: title,
      category: String(body.category || 'Websites').trim(),
      industry: String(body.industry || '').trim(),
      projectType: String(body.projectType || 'Client Work').trim(),
      year: String(body.year || new Date().getFullYear()).trim(),
      coverImage,
      gallery: coverImage ? [coverImage] : [],
      shortDescription: String(body.shortDescription || '').trim(),
      goal: String(body.goal || body.shortDescription || '').trim(),
      workSummary: String(body.workSummary || body.shortDescription || '').trim(),
      result: String(body.result || '').trim(),
      deliverables: normalizeArrayInput(body.deliverables),
      tags: normalizeArrayInput(body.tags),
      live: String(body.live || '').trim(),
      featured: Boolean(body.featured),
      isClientWork: body.projectType !== 'Internal Product' && body.projectType !== 'Concept',
      order: typeof body.order === 'number' ? body.order : count,
    })

    await recordActivity({
      action: 'New project added',
      detail: `${created.title} (${created.category})`,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, project: serializeProject(created) })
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
        return res.status(400).json({ ok: false, error: 'Project title is required.' })
      }
      update.title = title
      update.spineTitle = title
      if (!body.slug) update.slug = toSlug(title)
    }
    if (body.slug !== undefined && String(body.slug).trim()) {
      update.slug = toSlug(body.slug)
    }
    if (body.category !== undefined) update.category = String(body.category).trim()
    if (body.industry !== undefined) update.industry = String(body.industry).trim()
    if (body.projectType !== undefined) {
      update.projectType = String(body.projectType).trim()
      update.isClientWork = update.projectType !== 'Internal Product' && update.projectType !== 'Concept'
    }
    if (body.year !== undefined) update.year = String(body.year).trim()
    if (body.coverImage !== undefined) {
      const cover = String(body.coverImage).trim()
      update.coverImage = cover
      if (cover) update.gallery = [cover]
    }
    if (body.shortDescription !== undefined) update.shortDescription = String(body.shortDescription).trim()
    if (body.goal !== undefined) update.goal = String(body.goal).trim()
    if (body.workSummary !== undefined) update.workSummary = String(body.workSummary).trim()
    if (body.result !== undefined) update.result = String(body.result).trim()
    if (body.live !== undefined) update.live = String(body.live).trim()
    if (body.featured !== undefined) update.featured = Boolean(body.featured)
    if (body.deliverables !== undefined) update.deliverables = normalizeArrayInput(body.deliverables)
    if (body.tags !== undefined) update.tags = normalizeArrayInput(body.tags)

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
      detail: updated.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, project: serializeProject(updated) })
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
      action: 'Project removed',
      detail: deleted.title,
      category: 'project',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}

/* ==================== TEAM MEMBERS ==================== */

export async function createAdminTeamMember(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const fullName = String(body.fullName || '').trim()
    const designation = String(body.designation || '').trim()
    if (fullName.length < 2 || designation.length < 2) {
      return res.status(400).json({
        ok: false,
        error: 'Full name and designation are required.',
      })
    }

    const count = await TeamMember.countDocuments()
    const memberType = normalizeMemberType(body.memberType, body.isFounder)
    const skills = normalizeArrayInput(body.skills ?? body.expertise)
    const created = await TeamMember.create({
      fullName,
      designation,
      department: String(body.department || '').trim(),
      bio: String(body.bio || '').trim(),
      skills,
      expertise: skills,
      experience: String(body.experience || '').trim(),
      photo: String(body.photo || '').trim(),
      linkedin: String(body.linkedin || '').trim(),
      github: String(body.github || '').trim(),
      portfolioUrl: String(body.portfolioUrl || '').trim(),
      memberType,
      isFounder: memberType === 'Founder',
      published: body.published !== false,
      order: Number.isFinite(Number(body.order)) && body.order !== '' ? Number(body.order) : count,
    })

    await recordActivity({
      action: 'Team member added',
      detail: `${created.fullName} · ${created.designation}`,
      category: 'team',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, teamMember: serializeTeamMember(created) })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminTeamMember(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid team member ID.' })
    }

    const body = req.body ?? {}
    const update = {}
    if (body.fullName !== undefined) update.fullName = String(body.fullName).trim()
    if (body.designation !== undefined) update.designation = String(body.designation).trim()
    if (body.department !== undefined) update.department = String(body.department).trim()
    if (body.bio !== undefined) update.bio = String(body.bio).trim()
    if (body.skills !== undefined || body.expertise !== undefined) {
      const skills = normalizeArrayInput(body.skills ?? body.expertise)
      update.skills = skills
      update.expertise = skills
    }
    if (body.experience !== undefined) update.experience = String(body.experience).trim()
    if (body.photo !== undefined) update.photo = String(body.photo).trim()
    if (body.linkedin !== undefined) update.linkedin = String(body.linkedin).trim()
    if (body.github !== undefined) update.github = String(body.github).trim()
    if (body.portfolioUrl !== undefined) update.portfolioUrl = String(body.portfolioUrl).trim()
    if (body.memberType !== undefined || body.isFounder !== undefined) {
      const memberType = normalizeMemberType(body.memberType, body.isFounder)
      update.memberType = memberType
      update.isFounder = memberType === 'Founder'
    }
    if (body.published !== undefined) update.published = Boolean(body.published)
    if (body.order !== undefined && Number.isFinite(Number(body.order))) {
      update.order = Number(body.order)
    }

    const updated = await TeamMember.findByIdAndUpdate(
      id,
      { $set: update },
      { returnDocument: 'after' },
    ).lean()
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Team member not found.' })
    }

    await recordActivity({
      action: 'Team member updated',
      detail: updated.fullName,
      category: 'team',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, teamMember: serializeTeamMember(updated) })
  } catch (err) {
    return next(err)
  }
}

export async function deleteAdminTeamMember(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid team member ID.' })
    }

    const deleted = await TeamMember.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Team member not found.' })
    }

    await recordActivity({
      action: 'Team member removed',
      detail: deleted.fullName,
      category: 'team',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}

export async function reorderAdminTeamMembers(req, res, next) {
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

    await TeamMember.bulkWrite(
      orderedIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { order: idx } },
        },
      })),
    )

    await recordActivity({
      action: 'Team display order updated',
      detail: `Reordered ${orderedIds.length} team member(s)`,
      category: 'team',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, count: orderedIds.length })
  } catch (err) {
    return next(err)
  }
}

/* ==================== BLOGS ==================== */

export async function createAdminBlog(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const title = String(body.title || '').trim()
    if (title.length < 3) {
      return res.status(400).json({ ok: false, error: 'Blog title is required.' })
    }

    const baseSlug = toSlug(body.slug || title)
    const existing = await BlogPost.findOne({ slug: baseSlug }).lean()
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug
    const canPublish = hasPermission(req.admin?.role, PERMISSIONS.BLOGS_PUBLISH)
    if (body.status === 'published' && !canPublish) {
      return res.status(403).json({
        ok: false,
        error: 'Team Members can save blog drafts, but only Co-Founders or Super Admin can publish.',
      })
    }
    const status = body.status === 'published' ? 'published' : 'draft'

    const created = await BlogPost.create({
      title,
      slug,
      category: String(body.category || 'Web Development').trim(),
      excerpt: String(body.excerpt || '').trim(),
      content: String(body.content || '').trim(),
      coverImage: String(body.coverImage || '').trim(),
      ogImage: String(body.ogImage || '').trim(),
      authorName: String(body.authorName || req.admin?.name || 'Syed Ahmad Mohayyudin').trim(),
      readingTime: String(body.readingTime || '5 min read').trim(),
      seoTitle: String(body.seoTitle || '').trim(),
      seoDescription: String(body.seoDescription || '').trim(),
      canonicalUrl: String(body.canonicalUrl || '').trim(),
      status,
      publishedAt: status === 'published' ? new Date() : null,
    })

    await recordActivity({
      action: status === 'published' ? 'Blog article published' : 'Blog draft created',
      detail: created.title,
      category: 'blog',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, blog: serializeBlogPost(created) })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminBlog(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid blog ID.' })
    }

    const body = req.body ?? {}
    const update = {}
    if (body.title !== undefined) update.title = String(body.title).trim()
    if (body.slug !== undefined && String(body.slug).trim()) update.slug = toSlug(body.slug)
    if (body.category !== undefined) update.category = String(body.category).trim()
    if (body.excerpt !== undefined) update.excerpt = String(body.excerpt).trim()
    if (body.content !== undefined) update.content = String(body.content).trim()
    if (body.coverImage !== undefined) update.coverImage = String(body.coverImage).trim()
    if (body.ogImage !== undefined) update.ogImage = String(body.ogImage).trim()
    if (body.authorName !== undefined) update.authorName = String(body.authorName).trim()
    if (body.readingTime !== undefined) update.readingTime = String(body.readingTime).trim()
    if (body.seoTitle !== undefined) update.seoTitle = String(body.seoTitle).trim()
    if (body.seoDescription !== undefined) update.seoDescription = String(body.seoDescription).trim()
    if (body.canonicalUrl !== undefined) update.canonicalUrl = String(body.canonicalUrl).trim()
    if (body.status !== undefined && ['draft', 'published'].includes(body.status)) {
      if (body.status === 'published' && !hasPermission(req.admin?.role, PERMISSIONS.BLOGS_PUBLISH)) {
        return res.status(403).json({
          ok: false,
          error: 'Only Co-Founders or Super Admin can publish blog articles.',
        })
      }
      update.status = body.status
      if (body.status === 'published') update.publishedAt = new Date()
    }

    const updated = await BlogPost.findByIdAndUpdate(
      id,
      { $set: update },
      { returnDocument: 'after' },
    ).lean()
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Blog post not found.' })
    }

    await recordActivity({
      action: updated.status === 'published' ? 'Blog published / updated' : 'Blog draft updated',
      detail: updated.title,
      category: 'blog',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, blog: serializeBlogPost(updated) })
  } catch (err) {
    return next(err)
  }
}

export async function deleteAdminBlog(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid blog ID.' })
    }

    const deleted = await BlogPost.findByIdAndDelete(id)
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Blog post not found.' })
    }

    await recordActivity({
      action: 'Blog deleted',
      detail: deleted.title,
      category: 'blog',
      actor: req.admin?.name || 'Admin',
    })

    return res.json({ ok: true, deletedId: id })
  } catch (err) {
    return next(err)
  }
}

/* ==================== CLOUDINARY MEDIA UPLOAD ==================== */

export async function uploadAdminMedia(req, res) {
  try {
    const file = String(req.body?.file || '').trim()
    const folder = String(req.body?.folder || '').trim() || undefined

    if (!file || !file.startsWith('data:image/')) {
      return res.status(400).json({
        ok: false,
        error: 'Please select a valid image file to upload.',
      })
    }

    const uploaded = await uploadImageToCloudinary(file, { folder })
    await recordActivity({
      action: 'Media image uploaded',
      detail: uploaded.publicId,
      category: 'media',
      actor: req.admin?.name || 'Admin',
    })

    return res.status(201).json({ ok: true, media: uploaded })
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message || 'Image upload failed.' })
  }
}
