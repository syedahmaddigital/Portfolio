import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { uploadAdminImage } from '../../api.js'
import { readFileAsDataUrl } from './adminUtils.js'

export default function AdminMediaPage() {
  const { token, overview, refreshData, notify, uploadedAssets, setUploadedAssets } =
    useOutletContext()
  const [uploading, setUploading] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState('')

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 5 MB.')
      return
    }
    setUploading(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const res = await uploadAdminImage(token, { file: dataUrl })
      setUploadedAssets((prev) => [res.media, ...prev])
      await refreshData()
      notify('ok', 'Image uploaded to Cloudinary.')
    } catch (err) {
      notify('error', err.message || 'Cloudinary upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleCopy = async (url) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedUrl(url)
      window.setTimeout(() => setCopiedUrl(''), 2000)
    } catch {
      notify('error', 'Could not copy URL automatically.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[14px] border border-line bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-[18px] font-bold text-foreground">
              Cloudinary Image Upload
            </h2>
            <p className="mt-1 text-[14px] text-secondary">
              Upload portfolio screenshots, blog covers or team portraits directly to Cloudinary and copy the secure HTTPS URL.
            </p>
          </div>
          <span className="rounded-md border border-line px-2.5 py-1 text-[12px] font-semibold text-accent-text">
            Status: {overview?.system?.cloudinary === 'configured' ? 'Connected' : 'Not Configured'}
          </span>
        </div>

        <label className="mt-5 flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-line-strong bg-canvas/60 p-6 text-center transition-colors hover:border-brand">
          <span className="font-display text-[15.5px] font-bold text-foreground">
            {uploading ? 'Uploading to Cloudinary...' : 'Click to select an image (PNG, JPG, WebP)'}
          </span>
          <span className="mt-1 text-[13px] text-secondary">
            Maximum size: 5 MB · Stored in folder syed-ahmad-digital
          </span>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleUpload}
            className="sr-only"
          />
        </label>
      </div>

      {uploadedAssets.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">
            Uploaded This Session ({uploadedAssets.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {uploadedAssets.map((asset) => (
              <div
                key={asset.publicId}
                className="overflow-hidden rounded-[12px] border border-line bg-surface"
              >
                <img
                  src={asset.url}
                  alt={asset.publicId}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="space-y-2 p-3.5">
                  <p className="truncate text-[12px] text-secondary">{asset.publicId}</p>
                  <button
                    type="button"
                    onClick={() => handleCopy(asset.url)}
                    className="min-h-[36px] w-full rounded-[8px] border border-line-strong text-[12.5px] font-semibold text-foreground hover:border-brand hover:text-accent-text"
                  >
                    {copiedUrl === asset.url ? 'Copied URL!' : 'Copy Secure URL'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
