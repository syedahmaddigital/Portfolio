import mongoose from 'mongoose'
import { ACCOUNT_STATUSES, ACCOUNT_STATUS_LIST, ROLES, ROLE_LIST } from '../config/rbac.js'

const adminSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      trim: true,
      default: 'Syed Ahmad Admin',
      maxlength: 100,
    },
    // Preserved legacy alias kept synchronized with fullName
    name: {
      type: String,
      trim: true,
      default: 'Syed Ahmad Admin',
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    passwordSalt: {
      type: String,
      required: true,
      select: false,
    },
    // Strictly fixed three dashboard authorization roles (never job titles)
    role: {
      type: String,
      enum: ROLE_LIST,
      default: ROLES.TEAM_MEMBER,
      required: true,
    },
    accountStatus: {
      type: String,
      enum: ACCOUNT_STATUS_LIST,
      default: ACCOUNT_STATUSES.ACTIVE,
      required: true,
    },
    // Preserved legacy flag kept synchronized with accountStatus === 'Active'
    active: {
      type: Boolean,
      default: true,
    },
    profileImage: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    // Optional informational job title only — NEVER used for authorization
    jobTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    sessionVersion: {
      type: Number,
      default: 0,
    },
    // Preserved legacy alias kept synchronized with sessionVersion
    tokenVersion: {
      type: Number,
      default: 0,
    },
    // Marks the verified owner Super Admin record (set only by controlled migration)
    isVerifiedOwner: {
      type: Boolean,
      default: false,
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorSecret: {
      type: String,
      default: '',
      select: false,
    },
    twoFactorBackupCodes: {
      type: [String],
      default: [],
      select: false,
    },
    resetCodeHash: {
      type: String,
      default: '',
      select: false,
    },
    resetCodeExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  { timestamps: true },
)

// Keep backwards-compatible alias fields synchronized on save
adminSchema.pre('save', function syncAliases() {
  if (this.fullName && !this.name) this.name = this.fullName
  else if (this.name && !this.fullName) this.fullName = this.name
  else if (this.isModified('fullName')) this.name = this.fullName
  else if (this.isModified('name')) this.fullName = this.name

  if (this.isModified('accountStatus')) {
    this.active = this.accountStatus === ACCOUNT_STATUSES.ACTIVE
  } else if (this.isModified('active') && !this.isModified('accountStatus')) {
    this.accountStatus = this.active ? ACCOUNT_STATUSES.ACTIVE : ACCOUNT_STATUSES.DISABLED
  }

  if (this.isModified('sessionVersion')) {
    this.tokenVersion = this.sessionVersion
  } else if (this.isModified('tokenVersion') && !this.isModified('sessionVersion')) {
    this.sessionVersion = this.tokenVersion
  }
})

export default mongoose.model('Admin', adminSchema)
