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

export async function uploadImageToCloudinary(fileDataUri, { folder, format = 'webp' } = {}) {
  if (!isCloudinaryConfigured()) {
    throw new Error('Media storage is not configured on the server.')
  }

  const { cloudName, apiKey, folder: defaultFolder } = env.cloudinary
  const targetFolder = folder || defaultFolder
  const timestamp = Math.floor(Date.now() / 1000)
  const signParams = { folder: targetFolder, timestamp }
  if (format) signParams.format = format
  const signature = createUploadSignature(signParams)

  const form = new FormData()
  form.append('file', fileDataUri)
  form.append('api_key', apiKey)
  form.append('timestamp', String(timestamp))
  form.append('folder', targetFolder)
  if (format) form.append('format', format)
  form.append('signature', signature)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error?.message || 'Image upload failed.')
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width || 0,
    height: data.height || 0,
    bytes: data.bytes || 0,
    format: data.format || 'webp',
  }
}

export async function deleteImageFromCloudinary(publicId) {
  if (!isCloudinaryConfigured() || !publicId) return { result: 'skipped' }

  const { cloudName, apiKey } = env.cloudinary
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = createUploadSignature({ public_id: publicId, timestamp })

  const form = new FormData()
  form.append('public_id', publicId)
  form.append('api_key', apiKey)
  form.append('timestamp', String(timestamp))
  form.append('signature', signature)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: 'POST',
    body: form,
  })
  return res.json().catch(() => ({ result: 'unknown' }))
}
