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
    excerpt: { type: String, trim: true, maxlength: 400, default: '' },
    content: { type: String, trim: true, default: '' },
    coverImage: { type: String, trim: true, default: '' },
    authorName: { type: String, trim: true, default: 'Syed Ahmad Mohayyudin' },
    readingTime: { type: String, trim: true, default: '5 min read' },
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
