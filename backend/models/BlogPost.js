import mongoose from 'mongoose'

const blogPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    category: {
      type: String,
      default: 'Web Development',
      trim: true,
    },
    excerpt: { type: String, trim: true, maxlength: 500, default: '' },
    content: { type: String, trim: true, default: '' },
    coverImage: { type: String, trim: true, default: '' },
    ogImage: { type: String, trim: true, default: '' },
    authorName: { type: String, trim: true, default: 'Syed Ahmad Mohayyudin' },
    readingTime: { type: String, trim: true, default: '5 min read' },
    seoTitle: { type: String, trim: true, maxlength: 120, default: '' },
    seoDescription: { type: String, trim: true, maxlength: 320, default: '' },
    canonicalUrl: { type: String, trim: true, maxlength: 300, default: '' },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
    },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

export default mongoose.model('BlogPost', blogPostSchema)
