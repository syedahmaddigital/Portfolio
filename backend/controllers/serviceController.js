import { isDbConnected } from '../config/db.js'
import ServiceCategory from '../models/ServiceCategory.js'
import ServiceItem from '../models/ServiceItem.js'
import { serializeServiceCategory, serializeServiceItem } from './adminServiceController.js'

export async function getPublicServices(_req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) {
      return res.json({ categories: [], services: [] })
    }

    const [categoriesRaw, servicesRaw] = await Promise.all([
      ServiceCategory.find({ published: { $ne: false } }).sort({ order: 1, createdAt: 1 }).lean(),
      ServiceItem.find({ published: { $ne: false } }).sort({ order: 1, createdAt: 1 }).lean(),
    ])

    const services = servicesRaw.map(serializeServiceItem)
    const byCategory = new Map()
    services.forEach((svc) => {
      const list = byCategory.get(svc.categoryId) || []
      list.push(svc)
      byCategory.set(svc.categoryId, list)
    })

    const categories = categoriesRaw.map((catDoc) => {
      const cat = serializeServiceCategory(catDoc)
      const publishedServices = byCategory.get(cat.slug) || []
      return {
        ...cat,
        id: cat.slug,
        dbId: cat.id,
        services: publishedServices,
        publishedServices,
      }
    })

    return res.json({
      categories,
      services,
      featuredServices: services.filter((s) => s.featured),
    })
  } catch (err) {
    return next(err)
  }
}

export async function getPublicServiceBySlug(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const slug = String(req.params.slug || '').trim().toLowerCase()
    const svc = await ServiceItem.findOne({
      published: { $ne: false },
      $or: [{ slug }, { detailSlug: slug }],
    }).lean()

    if (!svc) {
      return res.status(404).json({ ok: false, error: 'Service not found.' })
    }

    return res.json({ ok: true, service: serializeServiceItem(svc) })
  } catch (err) {
    return next(err)
  }
}
