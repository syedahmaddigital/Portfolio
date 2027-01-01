import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { adminInputCls } from '../adminUtils.js'
import { useModalLock } from '../useModalLock.js'

const ASPECT_PRESETS = [
  { id: 'free', label: 'Original', ratio: null },
  { id: '16:10', label: '16:10', ratio: 16 / 10 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '1:1', label: '1:1', ratio: 1 },
]

function estimateBytesFromDataUrl(dataUrl) {
  if (!dataUrl) return 0
  const idx = dataUrl.indexOf(',')
  const base64Len = idx >= 0 ? dataUrl.length - idx - 1 : dataUrl.length
  return Math.round((base64Len * 3) / 4)
}

function formatKb(bytes) {
  if (!bytes) return '0 KB'
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export default function ImageCropModal({
  open,
  fileSrc,
  fileName = 'image.webp',
  mode = 'upload', // 'upload' | 'replace'
  initialAlt = '',
  busy = false,
  onCancel,
  onConfirm,
}) {
  useModalLock(open, onCancel)

  const canvasRef = useRef(null)
  const [imgEl, setImgEl] = useState(null)
  const [aspectId, setAspectId] = useState('free')
  const [zoom, setZoom] = useState(1)
  const [panX, setPanX] = useState(0) // -100 to 100
  const [panY, setPanY] = useState(0) // -100 to 100
  const [maxWidth, setMaxWidth] = useState(1600)
  const [quality, setQuality] = useState(0.84)
  const [altText, setAltText] = useState(initialAlt)
  const [outputStats, setOutputStats] = useState({ width: 0, height: 0, bytes: 0 })

  useEffect(() => {
    if (!open || !fileSrc) return undefined
    let active = true
    const img = new Image()
    img.onload = () => {
      if (!active) return
      setImgEl(img)
      setAspectId('free')
      setZoom(1)
      setPanX(0)
      setPanY(0)
      setAltText(initialAlt)
    }
    img.src = fileSrc
    return () => {
      active = false
    }
  }, [open, fileSrc, initialAlt])

  const selectedAspect = useMemo(
    () => ASPECT_PRESETS.find((p) => p.id === aspectId) || ASPECT_PRESETS[0],
    [aspectId],
  )

  const computeCropRect = (img, ratio, z, px, py) => {
    const nw = img.naturalWidth
    const nh = img.naturalHeight
    const targetRatio = ratio || nw / nh

    let cropW
    let cropH
    if (nw / nh > targetRatio) {
      cropH = nh
      cropW = nh * targetRatio
    } else {
      cropW = nw
      cropH = nw / targetRatio
    }

    cropW = cropW / z
    cropH = cropH / z

    const maxShiftX = Math.max(0, (nw - cropW) / 2)
    const maxShiftY = Math.max(0, (nh - cropH) / 2)

    const sx = (nw - cropW) / 2 + (px / 100) * maxShiftX
    const sy = (nh - cropH) / 2 + (py / 100) * maxShiftY

    return { sx, sy, sw: cropW, sh: cropH }
  }

  useEffect(() => {
    if (!open || !imgEl || !canvasRef.current) return
    const { sx, sy, sw, sh } = computeCropRect(imgEl, selectedAspect.ratio, zoom, panX, panY)

    const previewMaxW = 640
    const previewRatio = sw / sh
    const pw = Math.min(previewMaxW, Math.round(sw))
    const ph = Math.max(120, Math.round(pw / previewRatio))

    const canvas = canvasRef.current
    canvas.width = pw
    canvas.height = ph
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, pw, ph)
    ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, pw, ph)

    const outW = Math.min(maxWidth, Math.round(sw))
    const outH = Math.max(1, Math.round(outW / previewRatio))
    const sampleUrl = canvas.toDataURL('image/webp', quality)
    const scaleFactor = (outW * outH) / Math.max(1, pw * ph)
    const estBytes = Math.round(estimateBytesFromDataUrl(sampleUrl) * Math.min(scaleFactor, 2.5))
    setOutputStats({ width: outW, height: outH, bytes: estBytes })
  }, [open, imgEl, selectedAspect, zoom, panX, panY, maxWidth, quality])

  const handleConfirm = () => {
    if (!imgEl || busy) return
    const { sx, sy, sw, sh } = computeCropRect(imgEl, selectedAspect.ratio, zoom, panX, panY)
    const ratio = sw / sh
    const outW = Math.min(maxWidth, Math.round(sw))
    const outH = Math.max(1, Math.round(outW / ratio))

    const offscreen = document.createElement('canvas')
    offscreen.width = outW
    offscreen.height = outH
    const ctx = offscreen.getContext('2d')
    if (!ctx) return
    ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, outW, outH)

    let dataUrl = offscreen.toDataURL('image/webp', quality)
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = offscreen.toDataURL('image/jpeg', quality)
    }

    onConfirm?.({
      dataUrl,
      altText: altText.trim(),
      originalName: fileName,
      width: outW,
      height: outH,
    })
  }

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
      className="fixed inset-0 z-[125] flex items-center justify-center bg-[#080F1C]/84 p-3 backdrop-blur-md sm:p-5"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_32px_90px_rgba(0,0,0,0.6)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 id="crop-modal-title" className="font-display text-[17px] font-bold text-foreground">
              {mode === 'replace' ? 'Crop & Optimize Replacement Image' : 'Crop, Compress & Optimize (WebP)'}
            </h2>
            <p className="text-[12.5px] text-secondary">
              {fileName} · Output: {outputStats.width}×{outputStats.height}px · ~{formatKb(outputStats.bytes)} WebP
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close crop dialog"
            className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <div data-lenis-prevent className="admin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
          {/* Canvas Preview */}
          <div className="flex items-center justify-center overflow-hidden rounded-[12px] border border-line bg-canvas p-3">
            <canvas
              ref={canvasRef}
              className="max-h-[300px] max-w-full rounded-[8px] border border-line/60 object-contain"
            />
          </div>

          {/* Aspect Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-secondary">Crop Ratio:</span>
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setAspectId(preset.id)}
                className={`min-h-[32px] rounded-[8px] px-3 text-[12px] font-semibold transition-colors ${
                  aspectId === preset.id
                    ? 'bg-brand text-navy'
                    : 'border border-line bg-canvas text-secondary hover:text-foreground'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Controls */}
          <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-line bg-canvas/50 p-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-[12px] text-secondary">
                <span>Zoom</span>
                <span className="font-semibold text-foreground tabular-nums">{zoom.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#22D3EE]"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[12px] text-secondary">
                <span>WebP Compression Quality</span>
                <span className="font-semibold text-foreground tabular-nums">{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="0.95"
                step="0.02"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-[#22D3EE]"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[12px] text-secondary">
                <span>Horizontal Position</span>
                <span className="tabular-nums">{panX}%</span>
              </div>
              <input
                type="range"
                min="-100"
                max="100"
                step="2"
                value={panX}
                onChange={(e) => setPanX(Number(e.target.value))}
                className="w-full accent-[#22D3EE]"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[12px] text-secondary">
                <span>Vertical Position</span>
                <span className="tabular-nums">{panY}%</span>
              </div>
              <input
                type="range"
                min="-100"
                max="100"
                step="2"
                value={panY}
                onChange={(e) => setPanY(Number(e.target.value))}
                className="w-full accent-[#22D3EE]"
              />
            </div>

            <div>
              <label htmlFor="crop-maxw" className="mb-1 block text-[12px] text-secondary">
                Max Output Width
              </label>
              <select
                id="crop-maxw"
                value={maxWidth}
                onChange={(e) => setMaxWidth(Number(e.target.value))}
                className={adminInputCls}
              >
                <option value={800}>800px (Compact)</option>
                <option value={1200}>1200px (Standard Web)</option>
                <option value={1600}>1600px (High-Res Portfolio)</option>
                <option value={2000}>2000px (Ultra Crisp)</option>
              </select>
            </div>

            {mode === 'upload' && (
              <div>
                <label htmlFor="crop-alt" className="mb-1 block text-[12px] text-secondary">
                  Alt Text (SEO &amp; Accessibility)
                </label>
                <input
                  id="crop-alt"
                  type="text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Describe what is shown in this image"
                  className={adminInputCls}
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-line bg-canvas/40 px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy || !imgEl}
            className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
          >
            {busy ? 'Uploading WebP...' : mode === 'replace' ? 'Replace Image Site-Wide' : 'Upload Optimized WebP'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
