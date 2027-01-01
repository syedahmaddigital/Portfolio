import mongoose from 'mongoose'

const mediaAssetSchema = new mongoose.Schema(
  {
    publicId: { type: String, required: true, unique: true, trim: true },
    url: { type: String, required: true, trim: true },
    originalName: { type: String, trim: true, default: '' },
    folder: { type: String, trim: true, default: 'syed-ahmad-digital' },
    format: { type: String, trim: true, default: 'webp' },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    bytes: { type: Number, default: 0 },
    altText: { type: String, trim: true, maxlength: 220, default: '' },
    uploadedBy: { type: String, trim: true, default: 'Admin' },
  },
  { timestamps: true },
)

export default mongoose.model('MediaAsset', mediaAssetSchema)

