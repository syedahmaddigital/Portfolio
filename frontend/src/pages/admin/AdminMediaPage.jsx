import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useOutletContext } from 'react-router-dom'
import { adminMediaApi, broadcastSiteSync } from '../../services/adminCmsApi.js'
import {
  adminInputCls,
  formatAdminDate,
  prepareImageForUpload,
  readFileAsDataUrl,
} from './adminUtils.js'
import ImageCropModal from './media/ImageCropModal.jsx'
import { PERMISSIONS, usePermissions } from './permissions/index.js'
import { useModalLock } from './useModalLock.js'

function formatSize(bytes) {
  if (!bytes) return '—'
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export default function AdminMediaPage() {
  const { token, overview, refreshData, notify } = useOutletContext()
  const { can } = usePermissions()
  const canDeleteMedia = can(PERMISSIONS.MEDIA_DELETE)
  const [assets, setAssets] = useState([])
  const [stats, setStats] = useState({ total: 0, inUse: 0, unused: 0, totalBytes: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [usageFilter, setUsageFilter] = useState('all') // 'all' | 'in_use' | 'unused'
  const [copiedId, setCopiedId] = useState('')

  // Single crop/upload or replace state
  const [cropState, setCropState] = useState({
    open: false,
    mode: 'upload', // 'upload' | 'replace'
    targetAsset: null,
    fileSrc: '',
    fileName: '',
  })
  const [uploading, setUploading] = useState(false)
  const [batchProgress, setBatchProgress] = useState({ active: false, done: 0, total: 0 })

  // Preview lightbox & alt editor
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [altDraft, setAltDraft] = useState('')
  const [savingAlt, setSavingAlt] = useState(false)

  // Delete warning dialog (with live usage tracking!)
  const [deleteDialog, setDeleteDialog] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const replaceInputRef = useRef(null)

  useModalLock(Boolean(selectedAsset), () => setSelectedAsset(null))
  useModalLock(Boolean(deleteDialog), () => setDeleteDialog(null))

  const loadMedia = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const res = await adminMediaApi.list(token)
      setAssets(res.media || [])
      setStats(res.stats || { total: 0, inUse: 0, unused: 0, totalBytes: 0 })
    } catch (err) {
      notify('error', err.message || 'Could not load media library.')
    } finally {
      setLoading(false)
    }
  }, [token, notify])

  useEffect(() => {
    loadMedia()
  }, [loadMedia])

  // Single image pick -> opens Interactive Crop & WebP Compression Modal
  const handlePickSingle = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 12 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 12 MB.')
      return
    }
    try {
      const src = await readFileAsDataUrl(file)
      setCropState({
        open: true,
        mode: 'upload',
        targetAsset: null,
        fileSrc: src,
        fileName: file.name,
      })
    } catch (err) {
      notify('error', err.message || 'Could not read image.')
    }
  }

  // Multiple image upload -> auto WebP optimize & upload sequentially
  const handlePickMultiple = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length || !token) return

    setBatchProgress({ active: true, done: 0, total: files.length })
    let uploadedCount = 0
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i]
      if (file.size > 12 * 1024 * 1024) continue
      try {
        const optimized = await prepareImageForUpload(file, 1600)
        await adminMediaApi.upload(token, {
          file: optimized,
          folder: 'syed-ahmad-digital/library',
          originalName: file.name,
          altText: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
        })
        uploadedCount += 1
      } catch {
        // continue remaining files
      }
      setBatchProgress({ active: true, done: i + 1, total: files.length })
    }

    setBatchProgress({ active: false, done: 0, total: 0 })
    await Promise.all([loadMedia(), refreshData()])
    notify('ok', `Uploaded ${uploadedCount} optimized WebP image${uploadedCount === 1 ? '' : 's'} to Media Library.`)
  }

  // Confirm crop modal (either Upload new or Replace existing)
  const handleCropConfirm = async ({ dataUrl, altText, originalName }) => {
    if (!token || uploading) return
    setUploading(true)
    try {
      if (cropState.mode === 'replace' && cropState.targetAsset) {
        const res = await adminMediaApi.replace(token, cropState.targetAsset.id, {
          file: dataUrl,
          originalName,
        })
        setSelectedAsset(res.media)
        broadcastSiteSync('sa-projects-sync')
        broadcastSiteSync('sa-team-sync')
        broadcastSiteSync('sa-blogs-sync')
        broadcastSiteSync('sa-site-config-sync')
        notify('ok', 'Image replaced and updated across all linked pages.')
      } else {
        await adminMediaApi.upload(token, {
          file: dataUrl,
          folder: 'syed-ahmad-digital/library',
          originalName,
          altText,
        })
        notify('ok', 'Cropped WebP image uploaded to Media Library.')
      }
      setCropState({ open: false, mode: 'upload', targetAsset: null, fileSrc: '', fileName: '' })
      await Promise.all([loadMedia(), refreshData()])
    } catch (err) {
      notify('error', err.message || 'Image upload failed.')
    } finally {
      setUploading(false)
    }
  }

  // Trigger Replace flow for an existing asset
  const handlePickReplacement = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !selectedAsset) return
    try {
      const src = await readFileAsDataUrl(file)
      setCropState({
        open: true,
        mode: 'replace',
        targetAsset: selectedAsset,
        fileSrc: src,
        fileName: file.name,
      })
    } catch (err) {
      notify('error', err.message || 'Could not open replacement image.')
    }
  }

  const openPreview = (asset) => {
    setSelectedAsset(asset)
    setAltDraft(asset.altText || '')
  }

  const handleSaveAlt = async () => {
    if (!selectedAsset || !token || savingAlt) return
    setSavingAlt(true)
    try {
      const res = await adminMediaApi.update(token, selectedAsset.id, { altText: altDraft })
      setSelectedAsset(res.media)
      setAssets((prev) => prev.map((a) => (a.id === res.media.id ? res.media : a)))
      notify('ok', 'Image alt text saved.')
    } catch (err) {
      notify('error', err.message || 'Could not save alt text.')
    } finally {
      setSavingAlt(false)
    }
  }

  const handleCopy = async (asset) => {
    try {
      await navigator.clipboard.writeText(asset.url)
      setCopiedId(asset.id)
      window.setTimeout(() => setCopiedId(''), 1800)
    } catch {
      notify('error', 'Could not copy URL automatically.')
    }
  }

  const requestDelete = (asset) => {
    setDeleteDialog({
      asset,
      usages: asset.usages || [],
    })
  }

  const confirmDeleteAsset = async (force = false) => {
    if (!deleteDialog || !token || deleting) return
    setDeleting(true)
    try {
      await adminMediaApi.remove(token, deleteDialog.asset.id, { force })
      if (selectedAsset?.id === deleteDialog.asset.id) setSelectedAsset(null)
      setDeleteDialog(null)
      await Promise.all([loadMedia(), refreshData()])
      notify('ok', 'Image deleted from Media Library.')
    } catch (err) {
      if (err.status === 409 && err.data?.usages) {
        setDeleteDialog((prev) => (prev ? { ...prev, usages: err.data.usages } : prev))
      } else {
        notify('error', err.message || 'Could not delete image.')
      }
    } finally {
      setDeleting(false)
    }
  }

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return assets.filter((item) => {
      if (usageFilter === 'in_use' && !item.inUse) return false
      if (usageFilter === 'unused' && item.inUse) return false
      if (
        q &&
        !(item.originalName || '').toLowerCase().includes(q) &&
        !(item.altText || '').toLowerCase().includes(q) &&
        !(item.usages || []).some((u) => u.toLowerCase().includes(q))
      ) {
        return false
      }
      return true
    })
  }, [assets, search, usageFilter])

  return (
    <div className="space-y-6">
      {/* Header & Upload Bar */}
      <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[18px] font-bold text-foreground">
              Media Library &amp; WebP Optimizer
            </h2>
            <p className="mt-1 text-[13.5px] text-secondary">
              Upload, crop, compress to WebP, edit alt text, replace images site-wide, and track live file usage.
            </p>
          </div>
          <span className="rounded-md border border-line px-2.5 py-1 text-[12px] font-semibold text-accent-text">
            Storage: {overview?.system?.cloudinary === 'configured' ? 'Connected' : 'Check Config'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex min-h-[96px] cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-brand/60 bg-canvas/60 p-4 text-center transition-colors hover:border-brand hover:bg-brand/5">
            <span className="font-display text-[14.5px] font-bold text-foreground">
              + Upload &amp; Crop Single Image
            </span>
            <span className="mt-1 text-[12px] text-secondary">
              Interactive crop ratios, quality slider &amp; WebP conversion
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading || batchProgress.active}
              onChange={handlePickSingle}
              className="sr-only"
            />
          </label>

          <label className="flex min-h-[96px] cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-line-strong bg-canvas/60 p-4 text-center transition-colors hover:border-brand hover:bg-brand/5">
            <span className="font-display text-[14.5px] font-bold text-foreground">
              {batchProgress.active
                ? `Uploading ${batchProgress.done} / ${batchProgress.total}...`
                : '+ Multiple Image Upload'}
            </span>
            <span className="mt-1 text-[12px] text-secondary">
              Select multiple files — automatically compressed &amp; optimized as WebP
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading || batchProgress.active}
              onChange={handlePickMultiple}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Total Assets</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Used on Site</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-emerald-400 tabular-nums">{stats.inUse}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Unused Files</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-secondary tabular-nums">{stats.unused}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Library Size</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-accent-text tabular-nums">{formatSize(stats.totalBytes)}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-8">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename, alt text, or where image is used..."
            className={adminInputCls}
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={usageFilter}
            onChange={(e) => setUsageFilter(e.target.value)}
            className={adminInputCls}
            aria-label="Filter by usage"
          >
            <option value="all">All Media ({stats.total})</option>
            <option value="in_use">In Use on Website ({stats.inUse})</option>
            <option value="unused">Unused ({stats.unused})</option>
          </select>
        </div>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-60 animate-pulse rounded-[12px] border border-line bg-surface" />
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="rounded-[14px] border border-line bg-surface p-8 text-center text-[14.5px] text-secondary">
          {assets.length === 0
            ? 'No media assets uploaded yet. Upload your first image above to start building your library.'
            : 'No images match your current search or filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAssets.map((asset) => (
            <article
              key={asset.id}
              className="flex flex-col overflow-hidden rounded-[12px] border border-line bg-surface transition-colors hover:border-line-strong"
            >
              <button
                type="button"
                onClick={() => openPreview(asset)}
                className="group relative aspect-[16/10] w-full overflow-hidden bg-canvas text-left"
              >
                <img
                  src={asset.url}
                  alt={asset.altText || asset.originalName}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute top-2.5 left-2.5 rounded-md bg-[#080F1C]/80 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                  {(asset.format || 'webp').toUpperCase()}
                </span>
                <span
                  className={`absolute top-2.5 right-2.5 rounded-md px-2 py-0.5 text-[10.5px] font-bold backdrop-blur-sm ${
                    asset.inUse
                      ? 'bg-emerald-500/85 text-white'
                      : 'bg-[#080F1C]/75 text-slate-300'
                  }`}
                >
                  {asset.inUse ? `In Use (${asset.usages.length})` : 'Unused'}
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-foreground" title={asset.originalName}>
                    {asset.originalName}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-secondary tabular-nums">
                    {asset.width && asset.height ? `${asset.width}×${asset.height}px · ` : ''}
                    {formatSize(asset.bytes)}
                  </p>
                  {asset.inUse && (
                    <p className="mt-1 truncate text-[11.5px] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
                      Used in: {asset.usages[0]}
                      {asset.usages.length > 1 ? ` +${asset.usages.length - 1} more` : ''}
                    </p>
                  )}
                </div>

                <div className={`grid gap-1.5 text-[12px] font-semibold ${canDeleteMedia ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  <button
                    type="button"
                    onClick={() => openPreview(asset)}
                    className="min-h-[34px] rounded-[7px] border border-line-strong text-foreground hover:border-brand hover:text-accent-text"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(asset)}
                    className="min-h-[34px] rounded-[7px] border border-line-strong text-secondary hover:border-brand hover:text-foreground"
                  >
                    {copiedId === asset.id ? 'Copied!' : 'Copy URL'}
                  </button>
                  {canDeleteMedia && (
                    <button
                      type="button"
                      onClick={() => requestDelete(asset)}
                      className="min-h-[34px] rounded-[7px] border border-line text-rose-400 hover:border-rose-400/50 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Hidden replacement file picker */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        onChange={handlePickReplacement}
        className="sr-only"
      />

      {/* Interactive Crop & WebP Compression Modal */}
      <ImageCropModal
        open={cropState.open}
        fileSrc={cropState.fileSrc}
        fileName={cropState.fileName}
        mode={cropState.mode}
        initialAlt={cropState.fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ')}
        busy={uploading}
        onCancel={() =>
          setCropState({ open: false, mode: 'upload', targetAsset: null, fileSrc: '', fileName: '' })
        }
        onConfirm={handleCropConfirm}
      />

      {/* Image Preview Lightbox + Alt Text + Replace + Usage Tracker Modal */}
      {selectedAsset &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="media-inspect-title"
            className="fixed inset-0 z-[115] flex items-center justify-center bg-[#080F1C]/82 p-3 backdrop-blur-md sm:p-5"
            onClick={() => setSelectedAsset(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4">
                <div className="min-w-0">
                  <h3 id="media-inspect-title" className="truncate font-display text-[17px] font-bold text-foreground">
                    {selectedAsset.originalName}
                  </h3>
                  <p className="text-[12px] text-secondary">
                    {(selectedAsset.format || 'webp').toUpperCase()} · {selectedAsset.width}×{selectedAsset.height}px · {formatSize(selectedAsset.bytes)} · Uploaded {formatAdminDate(selectedAsset.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAsset(null)}
                  aria-label="Close image preview"
                  className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
                >
                  ✕
                </button>
              </div>

              <div data-lenis-prevent className="admin-scroll grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto overscroll-contain p-5 lg:grid-cols-12">
                <div className="flex items-center justify-center rounded-[12px] border border-line bg-canvas p-3 lg:col-span-7">
                  <img
                    src={selectedAsset.url}
                    alt={selectedAsset.altText || selectedAsset.originalName}
                    className="max-h-[380px] max-w-full rounded-[8px] object-contain"
                  />
                </div>

                <div className="space-y-4 lg:col-span-5">
                  {/* Alt Text */}
                  <div>
                    <label htmlFor="media-alt-input" className="mb-1 block text-[13px] font-medium text-foreground">
                      Alt Text (Accessibility &amp; SEO)
                    </label>
                    <input
                      id="media-alt-input"
                      type="text"
                      value={altDraft}
                      onChange={(e) => setAltDraft(e.target.value)}
                      placeholder="Describe this image..."
                      className={adminInputCls}
                    />
                    <button
                      type="button"
                      onClick={handleSaveAlt}
                      disabled={savingAlt}
                      className="mt-2 min-h-[36px] rounded-[8px] bg-brand px-3.5 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                    >
                      {savingAlt ? 'Saving...' : 'Save Alt Text'}
                    </button>
                  </div>

                  {/* Usage Tracking */}
                  <div className="rounded-[12px] border border-line bg-canvas/60 p-3.5">
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-accent-text">
                      File Usage Tracking
                    </p>
                    {selectedAsset.usages?.length ? (
                      <ul className="mt-2 space-y-1.5 text-[13px] text-foreground">
                        {selectedAsset.usages.map((u) => (
                          <li key={u} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                            <span>{u}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-[13px] text-secondary">
                        Not currently linked to any project, team member, blog post, or website setting.
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => replaceInputRef.current?.click()}
                      className="min-h-[40px] w-full rounded-[9px] border border-brand/60 bg-brand/10 px-4 text-[13px] font-semibold text-accent-text hover:bg-brand/20"
                    >
                      Replace Image (Auto-Updates Everywhere)
                    </button>
                    <div className={`grid gap-2 ${canDeleteMedia ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedAsset)}
                        className="min-h-[38px] rounded-[9px] border border-line-strong text-[13px] font-medium text-foreground hover:bg-canvas"
                      >
                        {copiedId === selectedAsset.id ? 'Copied!' : 'Copy URL'}
                      </button>
                      {canDeleteMedia && (
                        <button
                          type="button"
                          onClick={() => requestDelete(selectedAsset)}
                          className="min-h-[38px] rounded-[9px] border border-rose-400/40 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
                        >
                          Delete File
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Delete Warning Confirmation Dialog (Explicit In-Use Warning!) */}
      {deleteDialog &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="media-delete-title"
            className="fixed inset-0 z-[130] flex items-center justify-center bg-[#080F1C]/82 p-4 backdrop-blur-sm"
            onClick={() => setDeleteDialog(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-[14px] border border-line bg-surface p-5 shadow-2xl"
            >
              <h3 id="media-delete-title" className="font-display text-[17.5px] font-bold text-foreground">
                {deleteDialog.usages.length > 0 ? 'Warning: Image Currently In Use!' : 'Delete Media Asset?'}
              </h3>

              {deleteDialog.usages.length > 0 ? (
                <div className="space-y-2.5 rounded-[10px] border border-amber-400/40 bg-amber-500/10 p-3.5 text-[13.5px] text-amber-200 [html[data-theme='light']_&]:text-amber-900">
                  <p className="font-semibold">
                    This image is actively used on your live website ({deleteDialog.usages.length} location{deleteDialog.usages.length === 1 ? '' : 's'}):
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-[13px]">
                    {deleteDialog.usages.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                  <p className="text-[12.5px] opacity-90">
                    Deleting it may cause broken images on those pages. Consider using <strong>Replace Image</strong> instead.
                  </p>
                </div>
              ) : (
                <p className="text-[14px] text-secondary">
                  Delete <strong className="text-foreground">{deleteDialog.asset.originalName}</strong> permanently from your Media Library?
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteDialog(null)}
                  className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => confirmDeleteAsset(deleteDialog.usages.length > 0)}
                  className="min-h-[40px] rounded-[9px] bg-rose-500 px-4 text-[13.5px] font-semibold text-white hover:bg-rose-600 disabled:opacity-55"
                >
                  {deleting
                    ? 'Deleting...'
                    : deleteDialog.usages.length > 0
                      ? 'Delete Anyway'
                      : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
