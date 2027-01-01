import mongoose from 'mongoose'

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 1500 },
    author: { type: String, trim: true, default: 'Admin' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
)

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
      enum: [
        'new',
        'contacted',
        'proposal_sent',
        'negotiation',
        'won',
        'lost',
        'spam',
        'replied',
        'converted',
        'archived',
      ],
      default: 'new',
    },
    privateNotes: { type: String, trim: true, maxlength: 4000, default: '' },
    notesHistory: [noteSchema],
    followUpAt: { type: Date, default: null },
    followUpNote: { type: String, trim: true, maxlength: 300, default: '' },
    isSpam: { type: Boolean, default: false },
    spamReason: { type: String, trim: true, maxlength: 200, default: '' },
    lastContactedAt: { type: Date, default: null },
    ip: String,
  },
  { timestamps: true },
)

export default mongoose.model('Message', messageSchema)
