import mongoose from 'mongoose'

const serviceCategorySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    code: { type: String, trim: true, default: '' },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    shortTitle: { type: String, trim: true, maxlength: 60, default: '' },
    summary: { type: String, trim: true, maxlength: 600, default: '' },
    icon: { type: String, trim: true, default: 'layers' },
    contactService: { type: String, trim: true, default: 'Website & Software Development' },
    previewImage: { type: String, trim: true, default: '' },
    previewType: {
      type: String,
      enum: ['image', 'automation', 'design', 'marketing'],
      default: 'image',
    },
    defaultDeliverables: [{ type: String, trim: true }],
    published: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export default mongoose.model('ServiceCategory', serviceCategorySchema)
