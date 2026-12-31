import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    businessName: { type: String, trim: true, maxlength: 100 },
    company: { type: String, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 40 },
    location: { type: String, trim: true, maxlength: 80 },
    businessType: { type: String, trim: true, maxlength: 60 },
    industry: { type: String, trim: true, maxlength: 80 },
    project: { type: String, trim: true, maxlength: 100 },
    service: { type: String, trim: true, maxlength: 80 },
    budget: { type: String, trim: true, maxlength: 40 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['new', 'replied', 'converted', 'archived'],
      default: 'new',
    },
    ip: String,
  },
  { timestamps: true },
)

export default mongoose.model('Message', messageSchema)
