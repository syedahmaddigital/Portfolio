import mongoose from 'mongoose'

const serviceItemSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    categoryId: { type: String, required: true, trim: true, lowercase: true, index: true },
    categoryTitle: { type: String, trim: true, default: '' },
    categoryCode: { type: String, trim: true, default: '' },
    icon: { type: String, trim: true, default: 'code' },
    contactService: { type: String, trim: true, default: '' },
    deliverables: [{ type: String, trim: true }],
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    reviewStatus: { type: String, enum: ['verified', 'needs_review'], default: 'verified' },
    reviewNote: { type: String, trim: true, default: '' },
    order: { type: Number, default: 0 },

    // Service detail page content
    hasDetailPage: { type: Boolean, default: false },
    detailSlug: { type: String, trim: true, lowercase: true, default: '' },
    h1: { type: String, trim: true, maxlength: 180, default: '' },
    heroDescription: { type: String, trim: true, maxlength: 600, default: '' },
    overview: { type: String, trim: true, maxlength: 2500, default: '' },
    problemsSolved: [
      {
        title: { type: String, trim: true },
        detail: { type: String, trim: true },
      },
    ],
    whatsIncluded: [{ type: String, trim: true }],
    tools: [{ type: String, trim: true }],
    faqs: [
      {
        q: { type: String, trim: true },
        a: { type: String, trim: true },
      },
    ],

    // SEO settings
    seoTitle: { type: String, trim: true, maxlength: 120, default: '' },
    seoDescription: { type: String, trim: true, maxlength: 320, default: '' },
  },
  { timestamps: true },
)

export default mongoose.model('ServiceItem', serviceItemSchema)
