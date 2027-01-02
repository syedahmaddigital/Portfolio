import { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  WORD_LIMITS,
  adminInputCls,
  countWords,
  formatAdminDate,
  limitWords,
  wordCountTone,
} from '../adminUtils.js'
import { useModalLock } from '../useModalLock.js'

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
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
  useModalLock(open, onCancel)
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
  useModalLock(Boolean(project), onClose)
  if (!project || typeof document === 'undefined') return null

  const desktopSrc = project.desktopImage || project.coverImage || ''
  const mobileSrc = project.mobileImage || ''
  const gallery = Array.isArray(project.gallery) ? project.gallery.filter(Boolean) : []
  const techList =
    Array.isArray(project.technologies) && project.technologies.length
      ? project.technologies
      : Array.isArray(project.tags)
        ? project.tags
        : []

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-dialog-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
        className="admin-scroll max-h-[92vh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_28px_72px_rgba(0,0,0,0.5)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-canvas/95 px-5 py-4 backdrop-blur sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-text">
              Project Preview · {project.status} · /work/{project.slug}
            </p>
            <h2 id="preview-dialog-title" className="truncate font-display text-[19px] font-bold">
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
          {/* Desktop & Mobile Screenshots */}
          <div className={`grid grid-cols-1 gap-4 ${mobileSrc ? 'sm:grid-cols-12' : ''}`}>
            <div
              className={`${
                mobileSrc ? 'sm:col-span-8' : ''
              } overflow-hidden rounded-[12px] border border-line bg-navy`}
            >
              <div className="border-b border-line/60 bg-surface/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                Desktop Screenshot
              </div>
              <div className="aspect-[16/10] w-full bg-navy">
                {desktopSrc ? (
                  <img
                    src={desktopSrc}
                    alt={`${project.title} desktop screenshot`}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="grid h-full place-content-center text-sm text-secondary">
                    No desktop screenshot uploaded
                  </div>
                )}
              </div>
            </div>

            {mobileSrc && (
              <div className="overflow-hidden rounded-[12px] border border-line bg-navy sm:col-span-4">
                <div className="border-b border-line/60 bg-surface/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                  Mobile Screenshot
                </div>
                <div className="aspect-[9/14] max-h-[260px] w-full bg-navy sm:max-h-none">
                  <img
                    src={mobileSrc}
                    alt={`${project.title} mobile screenshot`}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Core Metadata Grid */}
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
              <dt className="text-secondary">Completion</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {project.completionDate || project.year || '—'}
              </dd>
            </div>
          </dl>

          {/* Placements & Industry */}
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
            <span className="rounded-md border border-line bg-surface px-2.5 py-1 text-secondary">
              Updated: {formatAdminDate(project.updatedAt)}
            </span>
          </div>

          {/* Descriptions */}
          {(project.shortDescription || project.fullDescription) && (
            <div className="space-y-2">
              {project.shortDescription && (
                <p className="text-[14.5px] font-medium leading-relaxed text-foreground">
                  {project.shortDescription}
                </p>
              )}
              {project.fullDescription && project.fullDescription !== project.shortDescription && (
                <p className="whitespace-pre-line text-[14px] leading-relaxed text-secondary">
                  {project.fullDescription}
                </p>
              )}
            </div>
          )}

          {/* Case Study: Challenge / Solution / Results */}
          {(project.challenge || project.solution || project.result) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {project.challenge && (
                <div className="rounded-[11px] border border-line bg-surface p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                    Client Challenge
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-secondary">
                    {project.challenge}
                  </p>
                </div>
              )}
              {project.solution && (
                <div className="rounded-[11px] border border-line bg-surface p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                    Solution
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-secondary">
                    {project.solution}
                  </p>
                </div>
              )}
              {project.result && (
                <div className="rounded-[11px] border border-line bg-surface p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
                    Project Results
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-secondary">
                    {project.result}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Technologies */}
          {techList.length > 0 && (
            <div>
              <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                Technologies Used
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {techList.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-line-strong bg-surface px-2.5 py-1 text-[12px] font-medium text-foreground"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Gallery Images */}
          {gallery.length > 0 && (
            <div>
              <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                Project Gallery ({gallery.length})
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {gallery.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="aspect-[16/10] overflow-hidden rounded-[9px] border border-line bg-navy"
                  >
                    <img
                      src={imgUrl}
                      alt={`${project.title} gallery ${idx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SEO Metadata */}
          {(project.seoTitle || project.seoDescription) && (
            <div className="rounded-[11px] border border-line bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
                SEO Search Preview
              </p>
              <p className="mt-1 text-[14.5px] font-semibold text-accent-text">
                {project.seoTitle || `${project.title} | Syed Ahmad Digital`}
              </p>
              <p className="text-[12px] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
                https://syedahmad.site/work/{project.slug}
              </p>
              {project.seoDescription && (
                <p className="mt-1 text-[13px] leading-relaxed text-secondary">
                  {project.seoDescription}
                </p>
              )}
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

const FORM_TABS = [
  { id: 'core', label: 'Core Details' },
  { id: 'media', label: 'Media & Gallery' },
  { id: 'story', label: 'Case Study' },
  { id: 'seo', label: 'SEO & Publish' },
]

const SUGGESTED_TECH = [
  'React',
  'Next.js',
  'Node.js',
  'Express',
  'Tailwind CSS',
  'Shopify',
  'WordPress',
  'n8n',
  'OpenAI',
  'Figma',
]

export function ProjectFormModal({
  open,
  editing,
  form,
  setForm,
  busy,
  uploadingField,
  onUploadImage,
  onUploadGallery,
  onSubmit,
  onClose,
  canArchive = true,
  canFeature = true,
  canReorder = true,
}) {
  const [activeTab, setActiveTab] = useState('core')
  const [techInput, setTechInput] = useState('')

  useModalLock(open, onClose)

  if (!open || typeof document === 'undefined') return null

  const technologies = Array.isArray(form.technologies) ? form.technologies : []
  const gallery = Array.isArray(form.gallery) ? form.gallery : []

  const handleTitleChange = (value) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: !editing ? slugify(value) : prev.slug,
    }))
  }

  const addTechnology = (raw) => {
    const items = String(raw || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    if (!items.length) return
    setForm((prev) => {
      const existing = Array.isArray(prev.technologies) ? prev.technologies : []
      const merged = [...existing]
      items.forEach((t) => {
        if (!merged.some((item) => item.toLowerCase() === t.toLowerCase())) {
          merged.push(t)
        }
      })
      return { ...prev, technologies: merged }
    })
    setTechInput('')
  }

  const removeTechnology = (tech) => {
    setForm((prev) => ({
      ...prev,
      technologies: (prev.technologies || []).filter((t) => t !== tech),
    }))
  }

  const removeGalleryIndex = (idx) => {
    setForm((prev) => ({
      ...prev,
      gallery: (prev.gallery || []).filter((_, i) => i !== idx),
    }))
  }

  const moveGalleryImage = (idx, dir) => {
    setForm((prev) => {
      const next = [...(prev.gallery || [])]
      const target = idx + dir
      if (target < 0 || target >= next.length) return prev
      const [moved] = next.splice(idx, 1)
      next.splice(target, 0, moved)
      return { ...prev, gallery: next }
    })
  }

  const tabIndex = FORM_TABS.findIndex((t) => t.id === activeTab)
  const effectiveSlug = form.slug || slugify(form.title) || 'project-slug'
  const seoTitleLen = (form.seoTitle || '').length
  const seoDescLen = (form.seoDescription || '').length

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-form-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_28px_72px_rgba(0,0,0,0.5)]"
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2 id="project-form-title" className="font-display text-[18px] font-bold">
              {editing ? 'Edit Project' : 'Add New Project'}
            </h2>
            <p className="text-[12.5px] text-secondary">
              Complete details, screenshots, case study, and SEO metadata.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project form"
            className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Project form sections"
          className="admin-scroll flex shrink-0 gap-1.5 overflow-x-auto border-b border-line bg-surface/60 px-4 py-2.5 sm:px-6"
        >
          {FORM_TABS.map((tab, idx) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? 'bg-brand text-navy'
                    : 'text-secondary hover:bg-canvas hover:text-foreground'
                }`}
              >
                <span className="text-[11px] opacity-75">0{idx + 1}</span>
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div data-lenis-prevent className="admin-scroll flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
            {/* TAB 1: CORE DETAILS */}
            {activeTab === 'core' && (
              <div className="space-y-4">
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
                      onChange={(e) => handleTitleChange(e.target.value)}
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
                      Project Category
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
                      placeholder="e.g. Healthcare, Retail & E-Commerce, Real Estate"
                      className={adminInputCls}
                    />
                  </div>

                  <div>
                    <span className="mb-1 block text-[13px] font-medium text-foreground">
                      Project Type
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {PROJECT_TYPES.map((type) => {
                        const selected = form.projectType === type
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, projectType: type }))}
                            className={`h-[44px] rounded-[9px] border text-[13px] font-semibold transition-colors ${
                              selected
                                ? 'border-brand bg-brand/15 text-accent-text'
                                : 'border-line-strong bg-canvas text-secondary hover:text-foreground'
                            }`}
                          >
                            {type}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pf-completion" className="mb-1 block text-[13px] font-medium text-foreground">
                      Completion Date
                    </label>
                    <input
                      id="pf-completion"
                      type="date"
                      value={form.completionDate}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          completionDate: e.target.value,
                          year: e.target.value ? e.target.value.slice(0, 4) : f.year,
                        }))
                      }
                      className={adminInputCls}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="pf-live" className="mb-1 block text-[13px] font-medium text-foreground">
                      Live Website URL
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
                </div>

                {/* Technologies Used (Chips Input) */}
                <div>
                  <label htmlFor="pf-tech" className="mb-1 block text-[13px] font-medium text-foreground">
                    Technologies Used
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="pf-tech"
                      type="text"
                      value={techInput}
                      onChange={(e) => setTechInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault()
                          addTechnology(techInput)
                        }
                      }}
                      placeholder="Type a technology and press Enter (e.g. React, Node.js)"
                      className={adminInputCls}
                    />
                    <button
                      type="button"
                      onClick={() => addTechnology(techInput)}
                      className="h-[44px] shrink-0 rounded-[10px] border border-line-strong bg-surface px-4 text-[13px] font-semibold text-accent-text hover:border-brand"
                    >
                      + Add
                    </button>
                  </div>

                  {technologies.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {technologies.map((tech) => (
                        <span
                          key={tech}
                          className="inline-flex items-center gap-1.5 rounded-[7px] border border-brand/35 bg-brand/10 px-2.5 py-1 text-[12.5px] font-medium text-foreground"
                        >
                          <span>{tech}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${tech}`}
                            onClick={() => removeTechnology(tech)}
                            className="text-secondary hover:text-rose-400"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11.5px] text-secondary">Quick add:</span>
                    {SUGGESTED_TECH.filter(
                      (s) => !technologies.some((t) => t.toLowerCase() === s.toLowerCase()),
                    )
                      .slice(0, 6)
                      .map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => addTechnology(s)}
                          className="rounded-md border border-line bg-surface px-2 py-0.5 text-[11.5px] text-secondary transition-colors hover:border-brand hover:text-foreground"
                        >
                          + {s}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MEDIA & GALLERY (DIRECT PICTURE UPLOADERS) */}
            {activeTab === 'media' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  {/* Desktop Screenshot Picker */}
                  <div className="rounded-[12px] border border-line bg-surface/60 p-4 sm:col-span-7">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[13.5px] font-semibold text-foreground">
                          Desktop Screenshot
                        </p>
                        <p className="text-[12px] text-secondary">
                          16:10 landscape preview shown on homepage &amp; work grid.
                        </p>
                      </div>
                      {form.desktopImage && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({ ...f, desktopImage: '', coverImage: '' }))
                          }
                          className="shrink-0 rounded-[7px] border border-line px-2.5 py-1 text-[11.5px] font-medium text-rose-400 hover:bg-rose-500/10"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    {form.desktopImage ? (
                      <div className="mt-3 space-y-2.5">
                        <div className="aspect-[16/10] w-full overflow-hidden rounded-[9px] border border-line bg-navy">
                          <img
                            src={form.desktopImage}
                            alt="Desktop screenshot preview"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <label className="inline-flex h-[38px] w-full cursor-pointer items-center justify-center rounded-[9px] border border-line-strong bg-canvas px-3.5 text-[12.5px] font-semibold text-accent-text transition-colors hover:border-brand">
                          <span>
                            {uploadingField === 'desktop' ? 'Uploading photo...' : 'Change Desktop Screenshot'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={Boolean(uploadingField)}
                            onChange={(e) => onUploadImage(e, 'desktop')}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="mt-3 flex aspect-[16/10] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-line-strong bg-canvas/70 p-4 text-center transition-colors hover:border-brand">
                        <span className="grid h-10 w-10 place-content-center rounded-full border border-line bg-surface text-accent-text">
                          +
                        </span>
                        <span className="text-[13px] font-semibold text-foreground">
                          {uploadingField === 'desktop' ? 'Uploading photo...' : 'Upload Desktop Picture'}
                        </span>
                        <span className="text-[11.5px] text-secondary">
                          PNG, JPG or WebP · Max 5 MB
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={Boolean(uploadingField)}
                          onChange={(e) => onUploadImage(e, 'desktop')}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>

                  {/* Mobile Screenshot Picker */}
                  <div className="rounded-[12px] border border-line bg-surface/60 p-4 sm:col-span-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[13.5px] font-semibold text-foreground">
                          Mobile Screenshot
                        </p>
                        <p className="text-[12px] text-secondary">
                          Portrait view for hero phone frame.
                        </p>
                      </div>
                      {form.mobileImage && (
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, mobileImage: '' }))}
                          className="shrink-0 rounded-[7px] border border-line px-2.5 py-1 text-[11.5px] font-medium text-rose-400 hover:bg-rose-500/10"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    {form.mobileImage ? (
                      <div className="mt-3 space-y-2.5">
                        <div className="mx-auto aspect-[9/14] max-h-[200px] overflow-hidden rounded-[10px] border border-line bg-navy">
                          <img
                            src={form.mobileImage}
                            alt="Mobile screenshot preview"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <label className="inline-flex h-[38px] w-full cursor-pointer items-center justify-center rounded-[9px] border border-line-strong bg-canvas px-3.5 text-[12.5px] font-semibold text-accent-text transition-colors hover:border-brand">
                          <span>
                            {uploadingField === 'mobile' ? 'Uploading photo...' : 'Change Mobile Screenshot'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={Boolean(uploadingField)}
                            onChange={(e) => onUploadImage(e, 'mobile')}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="mt-3 flex min-h-[180px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-line-strong bg-canvas/70 p-4 text-center transition-colors hover:border-brand">
                        <span className="grid h-10 w-10 place-content-center rounded-full border border-line bg-surface text-accent-text">
                          +
                        </span>
                        <span className="text-[13px] font-semibold text-foreground">
                          {uploadingField === 'mobile' ? 'Uploading photo...' : 'Upload Mobile Picture'}
                        </span>
                        <span className="text-[11.5px] text-secondary">
                          Portrait PNG, JPG or WebP
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={Boolean(uploadingField)}
                          onChange={(e) => onUploadImage(e, 'mobile')}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Multiple Gallery Images Picker */}
                <div className="rounded-[12px] border border-line bg-surface/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[13.5px] font-semibold text-foreground">
                        Project Gallery Photos ({gallery.length})
                      </h3>
                      <p className="text-[12px] text-secondary">
                        Select one or multiple pictures to showcase on the project page.
                      </p>
                    </div>
                    <label className="inline-flex h-[38px] cursor-pointer items-center justify-center rounded-[9px] bg-brand px-3.5 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2]">
                      <span>{uploadingField === 'gallery' ? 'Uploading photos...' : '+ Add Gallery Photos'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={Boolean(uploadingField)}
                        onChange={onUploadGallery}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {gallery.length > 0 ? (
                    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {gallery.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative overflow-hidden rounded-[9px] border border-line bg-navy"
                        >
                          <img
                            src={url}
                            alt={`Gallery photo ${idx + 1}`}
                            className="aspect-[16/10] w-full object-cover"
                          />
                          <div className="flex items-center justify-between gap-1 border-t border-line bg-canvas/95 px-2 py-1 text-[11px]">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label={`Move gallery photo ${idx + 1} left`}
                                onClick={() => moveGalleryImage(idx, -1)}
                                className="rounded px-1.5 py-0.5 text-secondary hover:bg-surface hover:text-foreground disabled:opacity-35"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                disabled={idx === gallery.length - 1}
                                aria-label={`Move gallery photo ${idx + 1} right`}
                                onClick={() => moveGalleryImage(idx, 1)}
                                className="rounded px-1.5 py-0.5 text-secondary hover:bg-surface hover:text-foreground disabled:opacity-35"
                              >
                                →
                              </button>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove gallery photo ${idx + 1}`}
                              onClick={() => removeGalleryIndex(idx)}
                              className="rounded px-1.5 py-0.5 font-semibold text-rose-400 hover:bg-rose-500/15"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}

                      <label className="flex aspect-[16/10] cursor-pointer flex-col items-center justify-center gap-1 rounded-[9px] border border-dashed border-line-strong bg-canvas/60 p-3 text-center transition-colors hover:border-brand">
                        <span className="text-lg font-bold text-accent-text">+</span>
                        <span className="text-[12px] font-medium text-secondary">Add More</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={Boolean(uploadingField)}
                          onChange={onUploadGallery}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  ) : (
                    <label className="mt-3 flex min-h-[110px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-line-strong bg-canvas/70 p-4 text-center transition-colors hover:border-brand">
                      <span className="text-[13px] font-semibold text-foreground">
                        {uploadingField === 'gallery' ? 'Uploading photos...' : 'Click to select multiple gallery pictures'}
                      </span>
                      <span className="text-[11.5px] text-secondary">
                        Upload additional screens, dashboards or design shots (max 5 MB each)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={Boolean(uploadingField)}
                        onChange={onUploadGallery}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: CASE STUDY */}
            {activeTab === 'story' && (
              <div className="space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label htmlFor="pf-short" className="text-[13px] font-medium text-foreground">
                      Short Description
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.shortDescription), WORD_LIMITS.projectShort)}`}>
                      {countWords(form.shortDescription)} / {WORD_LIMITS.projectShort} words
                    </span>
                  </div>
                  <textarea
                    id="pf-short"
                    rows={2}
                    value={form.shortDescription}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, shortDescription: limitWords(e.target.value, WORD_LIMITS.projectShort) }))
                    }
                    placeholder="Concise 1–2 line summary shown on portfolio cards..."
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label htmlFor="pf-full" className="text-[13px] font-medium text-foreground">
                      Full Description
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.fullDescription), WORD_LIMITS.projectFull)}`}>
                      {countWords(form.fullDescription)} / {WORD_LIMITS.projectFull} words
                    </span>
                  </div>
                  <textarea
                    id="pf-full"
                    rows={3}
                    value={form.fullDescription}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, fullDescription: limitWords(e.target.value, WORD_LIMITS.projectFull) }))
                    }
                    placeholder="Complete overview of the project scope, audience, and architecture..."
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor="pf-challenge" className="text-[13px] font-medium text-foreground">
                        Client Challenge
                      </label>
                      <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.challenge), WORD_LIMITS.projectChallenge)}`}>
                        {countWords(form.challenge)} / {WORD_LIMITS.projectChallenge} words
                      </span>
                    </div>
                    <textarea
                      id="pf-challenge"
                      rows={3}
                      value={form.challenge}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, challenge: limitWords(e.target.value, WORD_LIMITS.projectChallenge) }))
                      }
                      placeholder="What business or technical problem did the client face?"
                      className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor="pf-solution" className="text-[13px] font-medium text-foreground">
                        Solution
                      </label>
                      <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.solution), WORD_LIMITS.projectSolution)}`}>
                        {countWords(form.solution)} / {WORD_LIMITS.projectSolution} words
                      </span>
                    </div>
                    <textarea
                      id="pf-solution"
                      rows={3}
                      value={form.solution}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, solution: limitWords(e.target.value, WORD_LIMITS.projectSolution) }))
                      }
                      placeholder="How did Syed Ahmad Digital design and build the solution?"
                      className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor="pf-results" className="text-[13px] font-medium text-foreground">
                        Project Results
                      </label>
                      <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.result), WORD_LIMITS.projectResult)}`}>
                        {countWords(form.result)} / {WORD_LIMITS.projectResult} words
                      </span>
                    </div>
                    <textarea
                      id="pf-results"
                      rows={3}
                      value={form.result}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, result: limitWords(e.target.value, WORD_LIMITS.projectResult) }))
                      }
                      placeholder="Verified outcomes, launch milestone, or operational improvement..."
                      className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <label htmlFor="pf-deliv" className="mb-1 block text-[13px] font-medium text-foreground">
                      Key Deliverables (one per line)
                    </label>
                    <textarea
                      id="pf-deliv"
                      rows={3}
                      value={form.deliverables}
                      onChange={(e) => setForm((f) => ({ ...f, deliverables: e.target.value }))}
                      placeholder="Custom Web Architecture&#10;Responsive Mobile UI&#10;Admin CMS Integration"
                      className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: SEO & PUBLISH */}
            {activeTab === 'seo' && (
              <div className="space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="pf-seo-title" className="text-[13px] font-medium text-foreground">
                      SEO Title
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${seoTitleLen > 60 ? 'text-amber-400' : 'text-secondary'}`}>
                      {seoTitleLen} / 60 chars
                    </span>
                  </div>
                  <input
                    id="pf-seo-title"
                    type="text"
                    value={form.seoTitle}
                    onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                    placeholder={`${form.title || 'Project Name'} | Syed Ahmad Digital`}
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="pf-seo-desc" className="text-[13px] font-medium text-foreground">
                      SEO Meta Description
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${seoDescLen > 160 ? 'text-amber-400' : 'text-secondary'}`}>
                      {seoDescLen} / 160 chars
                    </span>
                  </div>
                  <textarea
                    id="pf-seo-desc"
                    rows={2}
                    value={form.seoDescription}
                    onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
                    placeholder="Concise search snippet describing this project and business value..."
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                {/* Live SERP Preview */}
                <div className="rounded-[11px] border border-line bg-surface p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
                    Google Search Preview
                  </p>
                  <p className="mt-1 truncate text-[15px] font-semibold text-accent-text">
                    {form.seoTitle || `${form.title || 'Untitled Project'} | Syed Ahmad Digital`}
                  </p>
                  <p className="truncate text-[12px] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
                    https://syedahmad.site/work/{effectiveSlug}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[12.5px] text-secondary">
                    {form.seoDescription ||
                      form.shortDescription ||
                      'Add an SEO meta description to customize how this project appears in search engines.'}
                  </p>
                </div>

                {/* Visibility & Placement Controls */}
                <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-line bg-surface/60 p-4 sm:grid-cols-2">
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
                      <option value="draft">Draft (Hidden from public)</option>
                      <option value="published">Published (Live)</option>
                      {(canArchive || form.status === 'archived') && (
                        <option value="archived">Archived</option>
                      )}
                    </select>
                  </div>

                  {canReorder && (
                    <div>
                      <label htmlFor="pf-order" className="mb-1 block text-[13px] font-medium text-foreground">
                        Display Order
                      </label>
                      <input
                        id="pf-order"
                        type="number"
                        value={form.order}
                        onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                        className={adminInputCls}
                      />
                    </div>
                  )}

                  {canFeature && (
                    <>
                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[9px] border border-line bg-canvas px-3.5 py-2.5 text-[13.5px] font-medium text-foreground">
                        <span>Show on Homepage</span>
                        <input
                          type="checkbox"
                          checked={form.featured}
                          onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                          className="h-4 w-4 accent-[#22D3EE]"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[9px] border border-line bg-canvas px-3.5 py-2.5 text-[13.5px] font-medium text-foreground">
                        <span>Show in Hero Slider</span>
                        <input
                          type="checkbox"
                          checked={form.showInHeroSlider}
                          onChange={(e) => setForm((f) => ({ ...f, showInHeroSlider: e.target.checked }))}
                          className="h-4 w-4 accent-[#22D3EE]"
                        />
                      </label>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer Navigation + Submit */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-line bg-surface/50 px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-2">
              {tabIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab(FORM_TABS[tabIndex - 1].id)}
                  className="min-h-[40px] rounded-[9px] border border-line-strong px-3.5 text-[13px] font-medium text-foreground hover:bg-canvas"
                >
                  ← Previous
                </button>
              )}
              {tabIndex < FORM_TABS.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveTab(FORM_TABS[tabIndex + 1].id)}
                  className="min-h-[40px] rounded-[9px] border border-brand/50 bg-brand/10 px-3.5 text-[13px] font-semibold text-accent-text hover:bg-brand/15"
                >
                  Next: {FORM_TABS[tabIndex + 1].label} →
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || Boolean(uploadingField)}
                className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {busy ? 'Saving...' : editing ? 'Save Changes' : 'Save Project'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
