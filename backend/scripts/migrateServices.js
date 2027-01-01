import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import ServiceCategory from '../models/ServiceCategory.js'
import ServiceItem from '../models/ServiceItem.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..', '..')
const BACKUP_DIR = join(__dirname, '..', 'backups')

const CATEGORY_ICONS = {
  'web-development': 'globe',
  'custom-software-development': 'code',
  ecommerce: 'shopping',
  'ai-automation': 'sparkles',
  'ui-ux-design': 'palette',
  'graphic-design-branding': 'layers',
  seo: 'search',
  'digital-marketing': 'megaphone',
  'maintenance-support': 'wrench',
}

const FEATURED_SLUGS = new Set([
  'business-website-development',
  'full-stack-web-development',
  'custom-business-software',
  'custom-e-commerce-development',
  'ai-chatbot-development',
  'n8n-workflow-automation',
  'website-ui-ux-design',
  'local-seo',
  'website-maintenance',
])

const catalogModule = await import(
  pathToFileURL(join(ROOT, 'frontend', 'src', 'data', 'servicesCatalog.js')).href
)
const detailsModule = await import(
  pathToFileURL(join(ROOT, 'frontend', 'src', 'data', 'serviceDetails.js')).href
)

const { serviceCategories, allCatalogServices, publishedCatalogServices } = catalogModule
const { serviceDetailPages, findServiceDetail } = detailsModule

// 1. Create full JSON backup BEFORE touching MongoDB
await mkdir(BACKUP_DIR, { recursive: true })
const backupPath = join(BACKUP_DIR, 'services-catalog-backup.json')
const backupPayload = {
  backedUpAt: new Date().toISOString(),
  counts: {
    categories: serviceCategories.length,
    totalServices: allCatalogServices.length,
    publishedServices: publishedCatalogServices.length,
    hiddenServices: allCatalogServices.length - publishedCatalogServices.length,
    editorialDetailPages: serviceDetailPages.length,
  },
  categories: serviceCategories,
  detailPages: serviceDetailPages,
}
await writeFile(backupPath, JSON.stringify(backupPayload, null, 2), 'utf8')
console.log(
  `Backup created: ${backupPath} (${serviceCategories.length} categories, ${publishedCatalogServices.length} published / ${allCatalogServices.length} total services)`,
)

// 2. Connect to MongoDB Atlas
const connected = await connectDatabase()
if (!connected) {
  console.error('Migration aborted: database connection failed.')
  process.exit(1)
}

try {
  // 3. Upsert all 9 categories preserving exact order
  for (let i = 0; i < serviceCategories.length; i += 1) {
    const cat = serviceCategories[i]
    await ServiceCategory.findOneAndUpdate(
      { slug: cat.id },
      {
        $setOnInsert: {
          slug: cat.id,
          code: cat.code,
          title: cat.title,
          shortTitle: cat.shortTitle,
          summary: cat.summary,
          icon: CATEGORY_ICONS[cat.id] || 'layers',
          contactService: cat.contactService,
          previewImage: cat.previewImage || '',
          previewType: cat.previewType || 'image',
          defaultDeliverables: cat.services?.[0]?.deliverables || [],
          published: true,
          order: i,
        },
      },
      { upsert: true, returnDocument: 'after' },
    )
  }

  // 4. Upsert all 95 services (87 published + 8 unconfirmed/hidden) preserving exact order & detail links
  for (const cat of serviceCategories) {
    for (let idx = 0; idx < cat.services.length; idx += 1) {
      const svc = cat.services[idx]
      const detailMatch = findServiceDetail(svc.slug)
      const detail = detailMatch?.page || null
      const isCanonicalDetail = Boolean(detail && !detailMatch.isAlias)

      await ServiceItem.findOneAndUpdate(
        { slug: svc.slug },
        {
          $setOnInsert: {
            slug: svc.slug,
            title: svc.title,
            description: svc.description,
            categoryId: cat.id,
            categoryTitle: cat.title,
            categoryCode: cat.code,
            icon: CATEGORY_ICONS[cat.id] || 'code',
            contactService: svc.contactService || cat.contactService,
            deliverables: Array.isArray(svc.deliverables) ? svc.deliverables : [],
            featured: FEATURED_SLUGS.has(svc.slug),
            published: Boolean(svc.published),
            reviewStatus: svc.reviewStatus || (svc.published ? 'verified' : 'needs_review'),
            reviewNote: svc.reviewNote || '',
            order: idx,
            hasDetailPage: Boolean(detail),
            detailSlug: detail ? detail.slug : '',
            h1: isCanonicalDetail ? detail.h1 : '',
            heroDescription: isCanonicalDetail ? detail.heroDescription : '',
            overview: isCanonicalDetail ? detail.overview : '',
            problemsSolved: isCanonicalDetail ? detail.problemsSolved || [] : [],
            whatsIncluded: isCanonicalDetail ? detail.whatsIncluded || [] : [],
            tools: isCanonicalDetail ? detail.tools || [] : [],
            faqs: isCanonicalDetail ? detail.faqs || [] : [],
            seoTitle: detail ? detail.seoTitle : `${svc.title} | Syed Ahmad Digital`,
            seoDescription: detail ? detail.seoDescription : svc.description,
          },
        },
        { upsert: true, returnDocument: 'after' },
      )
    }
  }

  // 5. Strict Post-Migration Verification against Backup
  const [dbCategories, dbServices] = await Promise.all([
    ServiceCategory.find().lean(),
    ServiceItem.find().lean(),
  ])

  const dbCatSlugs = new Set(dbCategories.map((c) => c.slug))
  const dbSvcBySlug = new Map(dbServices.map((s) => [s.slug, s]))

  const missingCategories = serviceCategories
    .map((c) => c.id)
    .filter((id) => !dbCatSlugs.has(id))

  const missingServices = allCatalogServices
    .map((s) => s.slug)
    .filter((slug) => !dbSvcBySlug.has(slug))

  const missingPublished = publishedCatalogServices
    .map((s) => s.slug)
    .filter((slug) => !dbSvcBySlug.get(slug)?.published)

  const dbPublishedCount = dbServices.filter((s) => s.published).length

  const report = {
    backupFile: backupPath,
    categoriesMigrated: dbCategories.length,
    totalServicesInDb: dbServices.length,
    publishedServicesInDb: dbPublishedCount,
    hiddenServicesInDb: dbServices.length - dbPublishedCount,
    missingCategories,
    missingServices,
    missingPublished,
    verified:
      missingCategories.length === 0 &&
      missingServices.length === 0 &&
      missingPublished.length === 0 &&
      dbCategories.length >= 9 &&
      dbPublishedCount >= 87,
  }

  console.log(JSON.stringify(report, null, 2))
  if (!report.verified) {
    process.exitCode = 1
  }
} finally {
  await disconnectDatabase()
}
