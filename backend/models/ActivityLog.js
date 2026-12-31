import mongoose from 'mongoose'

const activityLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true, maxlength: 120 },
    detail: { type: String, trim: true, maxlength: 240, default: '' },
    category: {
      type: String,
      enum: ['auth', 'project', 'team', 'blog', 'inquiry', 'media'],
      default: 'auth',
    },
    actor: { type: String, trim: true, default: 'Admin' },
  },
  { timestamps: true },
)

export default mongoose.model('ActivityLog', activityLogSchema)
