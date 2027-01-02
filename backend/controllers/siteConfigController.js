import { isDbConnected } from '../config/db.js'
import { PERMISSIONS, hasPermission } from '../config/rbac.js'
import SiteConfig from '../models/SiteConfig.js'
import { recordActivity } from '../utils/activity.js'

const DEFAULT_CONFIG = {
  homepage: {
    heroEyebrow: 'Web Development · Design · AI Automation',
    heroHeadingLine1: 'Digital experiences.',
    heroHeadingLine2: 'Smarter automation.',
    heroHeadingLine3: 'Real business growth.',
    heroDescription:
      'We build websites, custom software and AI-powered workflows that help businesses attract customers, reduce manual work and grow.',
    primaryCtaLabel: 'Start a Project',
    primaryCtaTo: '/contact',
    secondaryCtaLabel: 'Explore Our Work',
    secondaryCtaTo: '/work',
    aboutEyebrow: 'About Us',
    aboutHeading: 'Founder-led craft, built for real business outcomes.',
    aboutDescription:
      'Syed Ahmad Digital is a founder-led digital agency based in Multan, Pakistan. We combine full-stack web engineering, clean design, SEO and practical AI automation to help businesses earn trust and work smarter.',
    sections: {
      hero: true,
      featuredWork: true,
      services: true,
      industries: true,
      process: true,
      about: true,
      faq: true,
      contact: true,
    },
  },
  settings: {
    agencyName: 'Syed Ahmad Digital',
    shortName: 'Syed Ahmad',
    logo: '/sa-logo.png',
    favicon: '/sa-logo.png',
    whatsappNumber: '+92 318 6887951',
    email: 'syedahmaddigital@gmail.com',
    officeAddress: 'Multan, Pakistan',
    workingHours: 'Mon – Sat · 10:00 AM – 8:00 PM (PKT)',
    socials: {
      linkedin: 'https://www.linkedin.com/in/syed-ahmad-mohayyudin/',
      github: 'https://github.com/samagenticai',
      instagram: '',
      facebook: '',
      twitter: '',
      youtube: '',
    },
    maintenanceMode: false,
    maintenanceHeading: 'We are upgrading our website.',
    maintenanceMessage:
      'Syed Ahmad Digital is undergoing scheduled maintenance and will be back shortly. Reach us directly on WhatsApp or email anytime.',
  },
  legal: {
    privacyPolicy: { title: 'Privacy Policy', subtitle: '', lastUpdated: '', published: false, content: '' },
    termsAndConditions: { title: 'Terms & Conditions', subtitle: '', lastUpdated: '', published: false, content: '' },
    cookiePolicy: { title: 'Cookie Policy', subtitle: '', lastUpdated: '', published: false, content: '' },
  },
}

function mergeConfig(doc) {
  if (!doc) return DEFAULT_CONFIG
  return {
    homepage: {
      ...DEFAULT_CONFIG.homepage,
      ...(doc.homepage || {}),
      sections: {
        ...DEFAULT_CONFIG.homepage.sections,
        ...(doc.homepage?.sections || {}),
      },
    },
    settings: {
      ...DEFAULT_CONFIG.settings,
      ...(doc.settings || {}),
      socials: {
        ...DEFAULT_CONFIG.settings.socials,
        ...(doc.settings?.socials || {}),
      },
    },
    legal: {
      privacyPolicy: {
        ...DEFAULT_CONFIG.legal.privacyPolicy,
        ...(doc.legal?.privacyPolicy || {}),
      },
      termsAndConditions: {
        ...DEFAULT_CONFIG.legal.termsAndConditions,
        ...(doc.legal?.termsAndConditions || {}),
      },
      cookiePolicy: {
        ...DEFAULT_CONFIG.legal.cookiePolicy,
        ...(doc.legal?.cookiePolicy || {}),
      },
    },
    updatedAt: doc.updatedAt || null,
  }
}

export async function getPublicSiteConfig(_req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    if (!isDbConnected()) {
      return res.json({ ok: true, config: DEFAULT_CONFIG })
    }
    const doc = await SiteConfig.findOne({ key: 'main' }).lean()
    return res.json({ ok: true, config: mergeConfig(doc) })
  } catch (err) {
    return next(err)
  }
}

export async function getAdminSiteConfig(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }
    const role = req.admin?.role
    const canReadHomepage = hasPermission(role, PERMISSIONS.HOMEPAGE_READ)
    const canReadSettings = hasPermission(role, PERMISSIONS.SETTINGS_READ)
    const canEditSettings = hasPermission(role, PERMISSIONS.SETTINGS_WRITE)

    const doc = await SiteConfig.findOne({ key: 'main' }).lean()
    const merged = mergeConfig(doc)

    const config = {
      updatedAt: merged.updatedAt,
    }
    if (canReadHomepage) {
      config.homepage = merged.homepage
    }
    if (canReadSettings) {
      config.settings = merged.settings
      config.legal = merged.legal
    }

    return res.json({
      ok: true,
      access: {
        canEditHomepage: hasPermission(role, PERMISSIONS.HOMEPAGE_WRITE),
        canEditSettings,
      },
      config,
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateAdminSiteConfig(req, res, next) {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({ ok: false, error: 'Database is currently offline.' })
    }

    const body = req.body ?? {}
    const role = req.admin?.role

    // Strict per-section RBAC enforcement:
    // - Homepage copy/visibility requires homepage:write (SUPER_ADMIN, CO_FOUNDER)
    // - Website Settings & Legal Pages require settings:write (SUPER_ADMIN only)
    if (body.homepage && !hasPermission(role, PERMISSIONS.HOMEPAGE_WRITE)) {
      return res.status(403).json({
        ok: false,
        error: 'Access denied. You do not have permission to edit homepage settings.',
      })
    }
    if ((body.settings || body.legal) && !hasPermission(role, PERMISSIONS.SETTINGS_WRITE)) {
      return res.status(403).json({
        ok: false,
        error: 'Access denied. Only Super Admin or Co-Founder can modify website settings, maintenance mode, or legal pages.',
      })
    }

    const existing = await SiteConfig.findOne({ key: 'main' }).lean()
    const current = mergeConfig(existing)

    const nextHomepage = body.homepage
      ? {
          ...current.homepage,
          ...body.homepage,
          sections: {
            ...current.homepage.sections,
            ...(body.homepage.sections || {}),
          },
        }
      : current.homepage

    const nextSettings = body.settings
      ? {
          ...current.settings,
          ...body.settings,
          socials: {
            ...current.settings.socials,
            ...(body.settings.socials || {}),
          },
        }
      : current.settings

    const nextLegal = body.legal
      ? {
          privacyPolicy: {
            ...current.legal.privacyPolicy,
            ...(body.legal.privacyPolicy || {}),
          },
          termsAndConditions: {
            ...current.legal.termsAndConditions,
            ...(body.legal.termsAndConditions || {}),
          },
          cookiePolicy: {
            ...current.legal.cookiePolicy,
            ...(body.legal.cookiePolicy || {}),
          },
        }
      : current.legal

    const updated = await SiteConfig.findOneAndUpdate(
      { key: 'main' },
      {
        $set: {
          key: 'main',
          homepage: nextHomepage,
          settings: nextSettings,
          legal: nextLegal,
        },
      },
      { upsert: true, returnDocument: 'after' },
    ).lean()

    const maintenanceChanged =
      body.settings &&
      typeof body.settings.maintenanceMode === 'boolean' &&
      Boolean(body.settings.maintenanceMode) !== Boolean(current.settings.maintenanceMode)

    const activities = []
    if (maintenanceChanged) {
      activities.push(
        recordActivity({
          action: nextSettings.maintenanceMode
            ? 'Maintenance mode enabled'
            : 'Maintenance mode disabled',
          detail: nextSettings.agencyName,
          category: 'auth',
          actor: req.admin?.name || 'Admin',
        }),
      )
    }
    if (body.homepage) {
      activities.push(
        recordActivity({
          action: 'Homepage content updated',
          detail: nextHomepage.heroHeadingLine1 || nextSettings.agencyName,
          category: 'auth',
          actor: req.admin?.name || 'Admin',
        }),
      )
    }
    if (body.legal) {
      activities.push(
        recordActivity({
          action: 'Legal pages updated',
          detail: nextSettings.agencyName,
          category: 'auth',
          actor: req.admin?.name || 'Admin',
        }),
      )
    }
    if (body.settings && !maintenanceChanged) {
      activities.push(
        recordActivity({
          action: 'Website settings updated',
          detail: nextSettings.agencyName,
          category: 'auth',
          actor: req.admin?.name || 'Admin',
        }),
      )
    }
    await Promise.all(activities)

    return res.json({ ok: true, config: mergeConfig(updated) })
  } catch (err) {
    return next(err)
  }
}

