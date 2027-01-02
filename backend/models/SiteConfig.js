import mongoose from 'mongoose'

const legalDocSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    subtitle: { type: String, trim: true, default: '' },
    lastUpdated: { type: String, trim: true, default: '' },
    published: { type: Boolean, default: false },
    content: { type: String, default: '' },
  },
  { _id: false },
)

const siteConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },

    // Module 7 — Homepage Management
    homepage: {
      heroEyebrow: { type: String, trim: true, default: 'Web Development · Design · AI Automation' },
      heroHeadingLine1: { type: String, trim: true, default: 'Digital experiences.' },
      heroHeadingLine2: { type: String, trim: true, default: 'Smarter automation.' },
      heroHeadingLine3: { type: String, trim: true, default: 'Real business growth.' },
      heroDescription: {
        type: String,
        trim: true,
        default:
          'We build websites, custom software and AI-powered workflows that help businesses attract customers, reduce manual work and grow.',
      },
      primaryCtaLabel: { type: String, trim: true, default: 'Start a Project' },
      primaryCtaTo: { type: String, trim: true, default: '/contact' },
      secondaryCtaLabel: { type: String, trim: true, default: 'Explore Our Work' },
      secondaryCtaTo: { type: String, trim: true, default: '/work' },
      aboutEyebrow: { type: String, trim: true, default: 'About Us' },
      aboutHeading: {
        type: String,
        trim: true,
        default: 'Founder-led craft, built for real business outcomes.',
      },
      aboutDescription: {
        type: String,
        trim: true,
        default:
          'Syed Ahmad Digital is a founder-led digital agency based in Multan, Pakistan. We combine full-stack web engineering, clean design, SEO and practical AI automation to help businesses earn trust and work smarter.',
      },
      sections: {
        hero: { type: Boolean, default: true },
        featuredWork: { type: Boolean, default: true },
        services: { type: Boolean, default: true },
        industries: { type: Boolean, default: true },
        process: { type: Boolean, default: true },
        about: { type: Boolean, default: true },
        faq: { type: Boolean, default: true },
        contact: { type: Boolean, default: true },
      },
    },

    // Module 10 — Website Settings
    settings: {
      agencyName: { type: String, trim: true, default: 'Syed Ahmad Digital' },
      shortName: { type: String, trim: true, default: 'Syed Ahmad' },
      logo: { type: String, trim: true, default: '/sa-logo.png' },
      favicon: { type: String, trim: true, default: '/sa-logo.png' },
      whatsappNumber: { type: String, trim: true, default: '+92 318 6887951' },
      email: { type: String, trim: true, default: 'syedahmaddigital@gmail.com' },
      officeAddress: { type: String, trim: true, default: 'Multan, Pakistan' },
      workingHours: { type: String, trim: true, default: 'Mon – Sat · 10:00 AM – 8:00 PM (PKT)' },
      socials: {
        linkedin: { type: String, trim: true, default: 'https://www.linkedin.com/in/syed-ahmad-mohayyudin/' },
        github: { type: String, trim: true, default: 'https://github.com/samagenticai' },
        instagram: { type: String, trim: true, default: '' },
        facebook: { type: String, trim: true, default: '' },
        twitter: { type: String, trim: true, default: '' },
        youtube: { type: String, trim: true, default: '' },
      },
      maintenanceMode: { type: Boolean, default: false },
      maintenanceHeading: {
        type: String,
        trim: true,
        default: 'We are upgrading our website.',
      },
      maintenanceMessage: {
        type: String,
        trim: true,
        default:
          'Syed Ahmad Digital is undergoing scheduled maintenance and will be back shortly. Reach us directly on WhatsApp or email anytime.',
      },
    },

    // Legal Pages Management
    legal: {
      privacyPolicy: { type: legalDocSchema, default: () => ({}) },
      termsAndConditions: { type: legalDocSchema, default: () => ({}) },
      cookiePolicy: { type: legalDocSchema, default: () => ({}) },
    },

    // Global Security & Invitation Settings (Super Admin only)
    security: {
      require2FAForCoFounders: { type: Boolean, default: false },
      allowInvitations: { type: Boolean, default: true },
      defaultInviteRole: {
        type: String,
        enum: ['CO_FOUNDER', 'TEAM_MEMBER'],
        default: 'TEAM_MEMBER',
      },
      defaultInviteStatus: {
        type: String,
        enum: ['Pending', 'Active'],
        default: 'Active',
      },
      sessionMaxHours: { type: Number, default: 24, min: 1, max: 168 },
    },
  },
  { timestamps: true },
)

export default mongoose.model('SiteConfig', siteConfigSchema)

