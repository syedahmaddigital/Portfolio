import mongoose from 'mongoose'
import { ROLES } from '../config/rbac.js'

export const INVITATION_STATUSES = Object.freeze({
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  EXPIRED: 'Expired',
  REVOKED: 'Revoked',
  DELIVERY_FAILED: 'Delivery Failed',
})

export const INVITATION_STATUS_LIST = Object.freeze(Object.values(INVITATION_STATUSES))

export const DELIVERY_STATUSES = Object.freeze({
  QUEUED: 'Queued',
  SENT: 'Sent',
  DELIVERY_FAILED: 'Delivery Failed',
  NOT_CONFIGURED: 'Not Configured',
  DEV_SKIPPED: 'Test Mode (Skipped)',
})

export const DELIVERY_STATUS_LIST = Object.freeze(Object.values(DELIVERY_STATUSES))

const invitationSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
      index: true,
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    // Strictly limited to CO_FOUNDER or TEAM_MEMBER — never SUPER_ADMIN
    role: {
      type: String,
      enum: [ROLES.CO_FOUNDER, ROLES.TEAM_MEMBER],
      default: ROLES.TEAM_MEMBER,
      required: true,
    },
    welcomeMessage: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    invitedByName: {
      type: String,
      trim: true,
      default: 'Super Admin',
      maxlength: 100,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    tokenHash: {
      type: String,
      default: '',
      select: false,
      index: true,
    },
    status: {
      type: String,
      enum: INVITATION_STATUS_LIST,
      default: INVITATION_STATUSES.PENDING,
      required: true,
    },
    deliveryStatus: {
      type: String,
      enum: DELIVERY_STATUS_LIST,
      default: DELIVERY_STATUSES.QUEUED,
      required: true,
    },
    deliveryNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: 240,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
)

export default mongoose.model('Invitation', invitationSchema)
