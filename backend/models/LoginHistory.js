import mongoose from 'mongoose'

const loginHistorySchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    email: { type: String, required: true, trim: true, lowercase: true },
    status: {
      type: String,
      enum: ['success', 'failed', '2fa_failed', 'reset_requested', 'password_reset'],
      required: true,
    },
    ip: { type: String, trim: true, default: '' },
    userAgent: { type: String, trim: true, default: '' },
    deviceLabel: { type: String, trim: true, default: 'Web Browser' },
  },
  { timestamps: true },
)

export default mongoose.model('LoginHistory', loginHistorySchema)

