import { isDbConnected } from '../config/db.js'
import BlogPost from '../models/BlogPost.js'
import Project from '../models/Project.js'
import ServiceItem from '../models/ServiceItem.js'

const SITE_URL = 'https://syedahmad.site'

function serializePublicBlog(b) {
  return {
    id: String(b._id),
    slug: b.slug,
    title: b.title,
    category: b.category || 'Web Development',
    excerpt: b.excerpt || '',
    content: b.content || '',
    coverImage: b.coverImage || '',
    ogImage: b.ogImage || b.coverImage || '',
    authorName: b.authorName || 'Syed Ahmad Mohayyudin',
    readingTime: b.readingTime || '5 min read',
    seoTitle: b.seoTitle || b.title,
    seoDescription: b.seoDescription || b.excerpt || '',
    canonicalUrl: b.canonicalUrl || `${SITE_URL}/blog/${b.slug}`,
    status: b.status || 'published',
    publishedAt: b.publishedAt || b.createdAt,
    updatedAt: b.updatedAt || b.publishedAt || b.createdAt,
  }
}

export async function getPublicBlogs(_req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) return res.json([])
    const posts = await BlogPost.find({ status: 'published' })
      .sort({ publishedAt: -1, createdAt: -1 })
      .lean()
    return res.json(posts.map(serializePublicBlog))
  } catch (err) {
    return next(err)
  }
}

export async function getPublicBlogBySlug(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const slug = String(req.params.slug || '').trim().toLowerCase()
    const post = await BlogPost.findOne({ slug, status: 'published' }).lean()
    if (!post) {
      return res.status(404).json({ ok: false, error: 'Article not found.' })
    }
    return res.json({ ok: true, blog: serializePublicBlog(post) })
  } catch (err) {
    return next(err)
  }
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function getDynamicSitemap(_req, res, next) {
  try {
    const today = new Date().toISOString().slice(0, 10)
    const entries = [
      { loc: `${SITE_URL}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
      { loc: `${SITE_URL}/services`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
      { loc: `${SITE_URL}/ai-automation`, lastmod: today, changefreq: 'monthly', priority: '0.9' },
      { loc: `${SITE_URL}/work`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
      { loc: `${SITE_URL}/industries`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${SITE_URL}/industries/dental-clinics`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${SITE_URL}/industries/restaurants`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${SITE_URL}/industries/real-estate`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${SITE_URL}/about`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${SITE_URL}/team`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
      { loc: `${SITE_URL}/blog`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
      { loc: `${SITE_URL}/contact`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    ]

    if (isDbConnected()) {
      const [projects, services, blogs] = await Promise.all([
        Project.find({ $or: [{ status: 'published' }, { status: { $exists: false } }] })
          .select('slug updatedAt')
          .lean(),
        ServiceItem.find({ published: { $ne: false }, hasDetailPage: true })
          .select('slug detailSlug updatedAt')
          .lean(),
        BlogPost.find({ status: 'published' }).select('slug updatedAt publishedAt').lean(),
      ])

      const seen = new Set(entries.map((e) => e.loc))
      const add = (loc, date, changefreq, priority) => {
        if (seen.has(loc)) return
        seen.add(loc)
        const d = date ? new Date(date).toISOString().slice(0, 10) : today
        entries.push({ loc, lastmod: d, changefreq, priority })
      }

      projects.forEach((p) => {
        if (p.slug) add(`${SITE_URL}/work/${p.slug}`, p.updatedAt, 'monthly', '0.8')
      })
      services.forEach((s) => {
        const canonical = s.detailSlug || s.slug
        if (canonical) add(`${SITE_URL}/services/${canonical}`, s.updatedAt, 'monthly', '0.8')
      })
      blogs.forEach((b) => {
        if (b.slug) add(`${SITE_URL}/blog/${b.slug}`, b.updatedAt || b.publishedAt, 'weekly', '0.8')
      })
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
      .map(
        (e) =>
          `  <url><loc>${escapeXml(e.loc)}</loc><lastmod>${e.lastmod}</lastmod><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`,
      )
      .join('\n')}\n</urlset>\n`

    res.set('Content-Type', 'application/xml; charset=utf-8')
    res.set('Cache-Control', 'no-store')
    return res.send(xml)
  } catch (err) {
    return next(err)
  }
}

