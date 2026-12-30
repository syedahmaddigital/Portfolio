import crypto from 'node:crypto'
import { env } from './env.js'

const PLACEHOLDER_RE = /^<.*>$/

export function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary
  return Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      !PLACEHOLDER_RE.test(cloudName) &&
      !PLACEHOLDER_RE.test(apiKey) &&
      !PLACEHOLDER_RE.test(apiSecret),
  )
}

export function createUploadSignature(params = {}) {
  const { apiSecret } = env.cloudinary
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')

  return crypto
    .createHash('sha1')
    .update(`${sorted}${apiSecret}`)
    .digest('hex')
}

export async function uploadImageToCloudinary(fileDataUri, { folder } = {}) {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured. Set CLOUDINARY_* variables in backend/.env.')
  }

  const { cloudName, apiKey, folder: defaultFolder } = env.cloudinary
  const targetFolder = folder || defaultFolder
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = createUploadSignature({ folder: targetFolder, timestamp })

  const form = new FormData()
  form.append('file', fileDataUri)
  form.append('api_key', apiKey)
  form.append('timestamp', String(timestamp))
  form.append('folder', targetFolder)
  form.append('signature', signature)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error?.message || 'Cloudinary image upload failed.')
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height,
    format: data.format,
  }
}
