import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  adminInputCls,
  formatAdminDate,
} from '../adminUtils.js'

function useEscapeToClose(open, onClose) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'default',
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEscapeToClose(open, onCancel)
  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[14px] border border-line bg-canvas p-5 text-foreground shadow-[0_24px_64px_rgba(0,0,0,0.45)] sm:p-6"
      >
        <h2 id="confirm-dialog-title" className="font-display text-[18px] font-bold text-foreground">
          {title}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-secondary">{description}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-foreground transition-colors hover:bg-surface disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[40px] rounded-[9px] px-4 text-[13.5px] font-semibold transition-colors disabled:opacity-50 ${
              tone === 'danger'
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'bg-brand text-navy hover:bg-[#47DEF2]'
            }`}
          >
            {busy ? 'Applying...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function ProjectPreviewModal({ project, onClose, onEdit }) {
  useEscapeToClose(Boolean(project), onClose)
  if (!project || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-dialog-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_28px_72px_rgba(0,0,0,0.5)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-text">
              Project Preview · {project.status}
            </p>
            <h2 id="preview-dialog-title" className="truncate font-display text-[18px] font-bold">
              {project.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-line bg-navy">
            {project.coverImage ? (
              <img
                src={project.coverImage}
                alt={project.title}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="grid h-full place-content-center text-sm text-secondary">
                No cover image uploaded
              </div>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-[12px] border border-line bg-surface p-4 text-[13px] sm:grid-cols-4">
            <div>
              <dt className="text-secondary">Client</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{project.clientName || '—'}</dd>
            </div>
            <div>
              <dt className="text-secondary">Category</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{project.category}</dd>
            </div>
            <div>
              <dt className="text-secondary">Type</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{project.projectType}</dd>
            </div>
            <div>
              <dt className="text-secondary">Updated</dt>
              <dd className="mt-0.5 font-medium text-foreground">{formatAdminDate(project.updatedAt)}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-2 text-[12px] font-medium">
            <span className="rounded-md border border-line bg-surface px-2.5 py-1 text-foreground">
              Homepage: {project.featured ? 'Featured' : 'Hidden'}
            </span>
            <span className="rounded-md border border-line bg-surface px-2.5 py-1 text-foreground">
              Hero Slider: {project.showInHeroSlider ? 'Active' : 'Off'}
            </span>
            {project.industry && (
              <span className="rounded-md border border-line bg-surface px-2.5 py-1 text-secondary">
                Industry: {project.industry}
              </span>
            )}
          </div>

          {(project.shortDescription || project.goal) && (
            <p className="text-[14.5px] leading-relaxed text-secondary">
              {project.shortDescription || project.goal}
            </p>
          )}

          {project.deliverables?.length > 0 && (
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                Deliverables
              </h3>
              <ul className="mt-2 space-y-1.5 text-[13.5px] text-foreground">
                {project.deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onEdit(project)
                }}
                className="min-h-[40px] rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy"
              >
                Edit Project
              </button>
              {project.live && (
                <a
                  href={project.live}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[40px] items-center rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-foreground hover:bg-surface"
                >
                  Open Live URL ↗
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-[9px] px-3 text-[13.5px] font-medium text-secondary hover:text-foreground"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function ProjectFormModal({
  open,
  editing,
  form,
  setForm,
  busy,
  uploadingCover,
  onUploadCover,
  onSubmit,
  onClose,
}) {
  useEscapeToClose(open, onClose)
  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_28px_72px_rgba(0,0,0,0.5)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <h2 id="project-form-title" className="font-display text-[18px] font-bold">
            {editing ? 'Edit Project' : 'Add New Project'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project form"
            className="grid h-9 w-9 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-title" className="mb-1 block text-[13px] font-medium text-foreground">
                Project Name *
              </label>
              <input
                id="pf-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. UMI'Z WORLD"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="pf-client" className="mb-1 block text-[13px] font-medium text-foreground">
                Client Name
              </label>
              <input
                id="pf-client"
                type="text"
                value={form.clientName}
                onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
                placeholder="e.g. Laila Shamsi"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="pf-category" className="mb-1 block text-[13px] font-medium text-foreground">
                Category
              </label>
              <select
                id="pf-category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className={adminInputCls}
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pf-industry" className="mb-1 block text-[13px] font-medium text-foreground">
                Industry
              </label>
              <input
                id="pf-industry"
                type="text"
                value={form.industry}
                onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                placeholder="e.g. MERN Stack E-Commerce"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="pf-type" className="mb-1 block text-[13px] font-medium text-foreground">
                Project Type
              </label>
              <select
                id="pf-type"
                value={form.projectType}
                onChange={(e) => setForm((f) => ({ ...f, projectType: e.target.value }))}
                className={adminInputCls}
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pf-status" className="mb-1 block text-[13px] font-medium text-foreground">
                Publication Status
              </label>
              <select
                id="pf-status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className={adminInputCls}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label htmlFor="pf-live" className="mb-1 block text-[13px] font-medium text-foreground">
                Live URL
              </label>
              <input
                id="pf-live"
                type="url"
                value={form.live}
                onChange={(e) => setForm((f) => ({ ...f, live: e.target.value }))}
                placeholder="https://example.com"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="pf-order" className="mb-1 block text-[13px] font-medium text-foreground">
                Display Order
              </label>
              <input
                id="pf-order"
                type="number"
                value={form.order}
                onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                placeholder="0"
                className={adminInputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pf-cover" className="mb-1 block text-[13px] font-medium text-foreground">
              Cover Image URL (or Upload to Cloudinary)
            </label>
            <div className="flex gap-2">
              <input
                id="pf-cover"
                type="text"
                value={form.coverImage}
                onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                placeholder="https://res.cloudinary.com/..."
                className={adminInputCls}
              />
              <label className="inline-flex h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong bg-surface px-3.5 text-[13px] font-semibold text-accent-text hover:border-brand">
                <span>{uploadingCover ? 'Uploading...' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingCover}
                  onChange={onUploadCover}
                  className="sr-only"
                />
              </label>
            </div>
            {form.coverImage && (
              <div className="mt-2.5 overflow-hidden rounded-[10px] border border-line bg-surface p-2">
                <img
                  src={form.coverImage}
                  alt="Project thumbnail preview"
                  className="h-32 w-auto rounded-[6px] object-cover"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="pf-desc" className="mb-1 block text-[13px] font-medium text-foreground">
              Short Description
            </label>
            <textarea
              id="pf-desc"
              rows={2}
              value={form.shortDescription}
              onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              placeholder="Concise summary for portfolio listings..."
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[15px] text-foreground outline-none focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pf-deliv" className="mb-1 block text-[13px] font-medium text-foreground">
                Deliverables (one per line)
              </label>
              <textarea
                id="pf-deliv"
                rows={3}
                value={form.deliverables}
                onChange={(e) => setForm((f) => ({ ...f, deliverables: e.target.value }))}
                placeholder="MERN Architecture&#10;Mobile-First UI"
                className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2 text-[14px] text-foreground outline-none focus:border-brand"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="pf-tags" className="mb-1 block text-[13px] font-medium text-foreground">
                  Tags (comma-separated)
                </label>
                <input
                  id="pf-tags"
                  type="text"
                  value={form.tags}
                  onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                  placeholder="React, Node.js, MongoDB"
                  className={adminInputCls}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>Show on Homepage (Featured)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.showInHeroSlider}
                  onChange={(e) => setForm((f) => ({ ...f, showInHeroSlider: e.target.checked }))}
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>Include in Hero Slider</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {busy ? 'Saving...' : editing ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
