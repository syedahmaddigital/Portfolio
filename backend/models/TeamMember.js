import mongoose from 'mongoose'

const teamMemberSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    designation: { type: String, required: true, trim: true, maxlength: 100 },
    department: { type: String, trim: true, maxlength: 80, default: '' },
    bio: { type: String, trim: true, maxlength: 1000, default: '' },
    skills: [{ type: String, trim: true }],
    expertise: [{ type: String, trim: true }],
    experience: { type: String, trim: true, maxlength: 80, default: '' },
    photo: { type: String, trim: true, default: '' },
    linkedin: { type: String, trim: true, default: '' },
    github: { type: String, trim: true, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' },
    memberType: {
      type: String,
      enum: ['Founder', 'Co-Founder', 'Employee', 'Specialist', 'Intern'],
      default: 'Employee',
    },
    isFounder: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export default mongoose.model('TeamMember', teamMemberSchema)
