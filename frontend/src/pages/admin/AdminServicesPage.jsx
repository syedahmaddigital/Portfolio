import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useOutletContext } from 'react-router-dom'
import { adminServicesApi } from '../../services/adminServicesApi.js'
import {
  SERVICE_ICON_OPTIONS,
  WORD_LIMITS,
  adminInputCls,
  countWords,
  limitWords,
  wordCountTone,
} from './adminUtils.js'
import { PERMISSIONS, usePermissions } from './permissions/index.js'
import { ConfirmDialog } from './projects/ProjectModals.jsx'
import { ServiceIcon } from './services/ServiceIcons.jsx'
import { useModalLock } from './useModalLock.js'

const PAGE_SIZE = 20

const EMPTY_SERVICE_FORM = {
  title: '',
  categoryId: 'web-development',
  icon: 'code',
  description: '',
  deliverables: '',
  featured: false,
  published: true,
  order: 0,
  hasDetailPage: false,
  h1: '',
  heroDescription: '',
  overview: '',
  whatsIncluded: '',
  tools: '',
  seoTitle: '',
  seoDescription: '',
}

const EMPTY_CATEGORY_FORM = {
  title: '',
  shortTitle: '',
  summary: '',
  icon: 'layers',
  contactService: 'Website & Software Development',
  previewType: 'image',
  published: true,
}

function broadcastServicesSync() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem('sa-services-sync', String(Date.now()))
  } catch {
    // Ignore private mode restrictions
  }
  window.dispatchEvent(new Event('sa-services-sync'))
}

function GripIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="5.5" cy="3.5" r="1.15" />
      <circle cx="10.5" cy="3.5" r="1.15" />
      <circle cx="5.5" cy="8" r="1.15" />
      <circle cx="10.5" cy="8" r="1.15" />
      <circle cx="5.5" cy="12.5" r="1.15" />
      <circle cx="10.5" cy="12.5" r="1.15" />
    </svg>
  )
}

function InlineSwitch({ checked, disabled, activeLabel, inactiveLabel, activeTone = 'brand', onToggle }) {
  const toneCls =
    activeTone === 'emerald'
      ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
      : 'border-brand/45 bg-brand/12 text-accent-text'
  const trackCls = activeTone === 'emerald' ? 'bg-emerald-400' : 'bg-brand'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors disabled:opacity-45 ${
        checked ? toneCls : 'border-line bg-canvas text-secondary hover:text-foreground'
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors ${
          checked ? trackCls : 'bg-line-strong'
        }`}
      >
        <span
          className={`inline-block h-2.5 w-2.5 rounded-full bg-navy transition-transform ${
            checked ? 'translate-x-3' : 'translate-x-0.5'
          }`}
        />
      </span>
      <span>{checked ? activeLabel : inactiveLabel}</span>
    </button>
  )
}

function ServiceFormModal({
  open,
  editing,
  categories,
  form,
  setForm,
  busy,
  onSubmit,
  onClose,
}) {
  const [tab, setTab] = useState('basics')

  useModalLock(open, onClose)

  if (!open || typeof document === 'undefined') return null

  const slugPreview = (form.title || 'service-name')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_28px_72px_rgba(0,0,0,0.5)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="service-modal-title" className="font-display text-[18px] font-bold leading-snug">
              {editing ? 'Edit Service' : 'Add New Service'}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-secondary">
              Configure description, icon, detail page content, and SEO metadata.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service form"
            className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        {/* Modal Tabs */}
        <div role="tablist" className="admin-scroll flex shrink-0 gap-1.5 overflow-x-auto border-b border-line bg-surface/60 px-5 py-2.5 sm:px-6">
          {[
            { id: 'basics', label: '01 Basics & Icon' },
            { id: 'detail', label: '02 Detail Page' },
            { id: 'seo', label: '03 SEO Settings' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center rounded-[8px] px-3 py-2 text-[12.5px] font-semibold leading-none transition-colors ${
                tab === t.id
                  ? 'bg-brand text-navy'
                  : 'text-secondary hover:bg-canvas hover:text-foreground'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div data-lenis-prevent className="admin-scroll flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
            {tab === 'basics' && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="svc-title" className="mb-1 block text-[13px] font-medium text-foreground">
                      Service Name *
                    </label>
                    <input
                      id="svc-title"
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="e.g. Custom Web Application"
                      className={adminInputCls}
                    />
                  </div>

                  <div>
                    <label htmlFor="svc-cat" className="mb-1 block text-[13px] font-medium text-foreground">
                      Category *
                    </label>
                    <select
                      id="svc-cat"
                      value={form.categoryId}
                      onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                      className={adminInputCls}
                    >
                      {categories.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {cat.code ? `${cat.code} — ` : ''}{cat.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label htmlFor="svc-desc" className="text-[13px] font-medium text-foreground">
                      Description *
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.description), WORD_LIMITS.serviceDesc)}`}>
                      {countWords(form.description)} / {WORD_LIMITS.serviceDesc} words
                    </span>
                  </div>
                  <textarea
                    id="svc-desc"
                    rows={2}
                    required
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: limitWords(e.target.value, WORD_LIMITS.serviceDesc) }))
                    }
                    placeholder="Clear business-friendly summary shown in the Services directory..."
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                {/* Service Icon Picker */}
                <div>
                  <span className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Service Icon
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                    {SERVICE_ICON_OPTIONS.map((opt) => {
                      const active = form.icon === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, icon: opt.id }))}
                          className={`flex flex-col items-center justify-center gap-1 rounded-[9px] border py-2 text-[11.5px] font-medium transition-colors ${
                            active
                              ? 'border-brand bg-brand/15 text-accent-text'
                              : 'border-line bg-surface text-secondary hover:border-line-strong hover:text-foreground'
                          }`}
                        >
                          <ServiceIcon name={opt.id} className="h-4 w-4" />
                          <span>{opt.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="svc-deliv" className="mb-1 block text-[13px] font-medium text-foreground">
                    Key Deliverables (one per line)
                  </label>
                  <textarea
                    id="svc-deliv"
                    rows={3}
                    value={form.deliverables}
                    onChange={(e) => setForm((f) => ({ ...f, deliverables: e.target.value }))}
                    placeholder="Responsive UI architecture&#10;Clean API integration&#10;Production deployment"
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2 text-[14px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-line bg-surface/60 p-4 sm:grid-cols-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[8px] border border-line bg-canvas px-3 py-2.5 text-[13px] font-medium">
                    <span>Published</span>
                    <input
                      type="checkbox"
                      checked={form.published}
                      onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                      className="h-4 w-4 accent-[#22D3EE]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between gap-2 rounded-[8px] border border-line bg-canvas px-3 py-2.5 text-[13px] font-medium">
                    <span>Featured</span>
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                      className="h-4 w-4 accent-[#22D3EE]"
                    />
                  </label>

                  <div>
                    <label htmlFor="svc-order" className="sr-only">
                      Display Order
                    </label>
                    <input
                      id="svc-order"
                      type="number"
                      value={form.order}
                      onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                      placeholder="Order"
                      className={adminInputCls}
                    />
                  </div>
                </div>
              </>
            )}

            {tab === 'detail' && (
              <>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[11px] border border-line bg-surface/60 p-4">
                  <div>
                    <p className="text-[14px] font-semibold text-foreground">
                      Enable Dedicated Service Detail Page
                    </p>
                    <p className="text-[12px] text-secondary">
                      Publishes a standalone landing page at /services/{editing?.detailSlug || editing?.slug || slugPreview}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.hasDetailPage}
                    onChange={(e) => setForm((f) => ({ ...f, hasDetailPage: e.target.checked }))}
                    className="h-4 w-4 accent-[#22D3EE]"
                  />
                </label>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label htmlFor="svc-h1" className="text-[13px] font-medium text-foreground">
                      Detail Page Headline (H1)
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.h1), WORD_LIMITS.serviceH1)}`}>
                      {countWords(form.h1)} / {WORD_LIMITS.serviceH1} words
                    </span>
                  </div>
                  <input
                    id="svc-h1"
                    type="text"
                    value={form.h1}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, h1: limitWords(e.target.value, WORD_LIMITS.serviceH1) }))
                    }
                    placeholder={`e.g. ${form.title || 'Service'} built for measurable business growth.`}
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label htmlFor="svc-hero-desc" className="text-[13px] font-medium text-foreground">
                      Hero Introduction
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.heroDescription), WORD_LIMITS.serviceHero)}`}>
                      {countWords(form.heroDescription)} / {WORD_LIMITS.serviceHero} words
                    </span>
                  </div>
                  <textarea
                    id="svc-hero-desc"
                    rows={2}
                    value={form.heroDescription}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, heroDescription: limitWords(e.target.value, WORD_LIMITS.serviceHero) }))
                    }
                    placeholder="Concise introduction displayed beneath the page headline..."
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label htmlFor="svc-overview" className="text-[13px] font-medium text-foreground">
                      Full Service Overview
                    </label>
                    <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.overview), WORD_LIMITS.serviceOverview)}`}>
                      {countWords(form.overview)} / {WORD_LIMITS.serviceOverview} words
                    </span>
                  </div>
                  <textarea
                    id="svc-overview"
                    rows={3}
                    value={form.overview}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, overview: limitWords(e.target.value, WORD_LIMITS.serviceOverview) }))
                    }
                    placeholder="Explain how this service works and why businesses choose Syed Ahmad Digital..."
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="svc-included" className="mb-1 block text-[13px] font-medium text-foreground">
                      What&apos;s Included (one per line)
                    </label>
                    <textarea
                      id="svc-included"
                      rows={3}
                      value={form.whatsIncluded}
                      onChange={(e) => setForm((f) => ({ ...f, whatsIncluded: e.target.value }))}
                      placeholder="Discovery & Architecture&#10;Responsive Implementation&#10;QA & Deployment"
                      className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2 text-[13.5px] text-foreground outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <label htmlFor="svc-tools" className="mb-1 block text-[13px] font-medium text-foreground">
                      Tools &amp; Technologies (comma-separated)
                    </label>
                    <textarea
                      id="svc-tools"
                      rows={3}
                      value={form.tools}
                      onChange={(e) => setForm((f) => ({ ...f, tools: e.target.value }))}
                      placeholder="React, Next.js, Node.js, Tailwind CSS"
                      className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2 text-[13.5px] text-foreground outline-none focus:border-brand"
                    />
                  </div>
                </div>
              </>
            )}

            {tab === 'seo' && (
              <>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="svc-seo-title" className="text-[13px] font-medium text-foreground">
                      SEO Title
                    </label>
                    <span className="text-[11.5px] tabular-nums text-secondary">
                      {(form.seoTitle || '').length} / 60 chars
                    </span>
                  </div>
                  <input
                    id="svc-seo-title"
                    type="text"
                    value={form.seoTitle}
                    onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                    placeholder={`${form.title || 'Service'} | Syed Ahmad Digital`}
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="svc-seo-desc" className="text-[13px] font-medium text-foreground">
                      SEO Meta Description
                    </label>
                    <span className="text-[11.5px] tabular-nums text-secondary">
                      {(form.seoDescription || '').length} / 160 chars
                    </span>
                  </div>
                  <textarea
                    id="svc-seo-desc"
                    rows={3}
                    value={form.seoDescription}
                    onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
                    placeholder="Concise search snippet explaining this service..."
                    className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                  />
                </div>

                <div className="rounded-[11px] border border-line bg-surface p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
                    Search Result Preview
                  </p>
                  <p className="mt-1 truncate text-[15px] font-semibold text-accent-text">
                    {form.seoTitle || `${form.title || 'Service Name'} | Syed Ahmad Digital`}
                  </p>
                  <p className="truncate text-[12px] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
                    https://syedahmad.site/services/{editing?.detailSlug || editing?.slug || slugPreview}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[12.5px] text-secondary">
                    {form.seoDescription || form.description || 'Add an SEO meta description for search engines.'}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap justify-end gap-2.5 border-t border-line bg-surface/50 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {busy ? 'Saving...' : editing ? 'Save Changes' : 'Add Service'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

function CategoryFormModal({ open, editing, form, setForm, busy, onSubmit, onClose }) {
  useModalLock(open, onClose)

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_28px_72px_rgba(0,0,0,0.5)]"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="cat-modal-title" className="font-display text-[18px] font-bold">
            {editing ? 'Edit Category' : 'Add Service Category'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category form"
            className="grid h-9 w-9 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cat-title" className="mb-1 block text-[13px] font-medium text-foreground">
                Category Name *
              </label>
              <input
                id="cat-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Cloud & DevOps"
                className={adminInputCls}
              />
            </div>
            <div>
              <label htmlFor="cat-short" className="mb-1 block text-[13px] font-medium text-foreground">
                Short Label
              </label>
              <input
                id="cat-short"
                type="text"
                value={form.shortTitle}
                onChange={(e) => setForm((f) => ({ ...f, shortTitle: e.target.value }))}
                placeholder="e.g. Cloud"
                className={adminInputCls}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="cat-summary" className="text-[13px] font-medium text-foreground">
                Category Summary
              </label>
              <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.summary), WORD_LIMITS.categorySummary)}`}>
                {countWords(form.summary)} / {WORD_LIMITS.categorySummary} words
              </span>
            </div>
            <textarea
              id="cat-summary"
              rows={2}
              value={form.summary}
              onChange={(e) =>
                setForm((f) => ({ ...f, summary: limitWords(e.target.value, WORD_LIMITS.categorySummary) }))
              }
              placeholder="Short description shown at the top of this category..."
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-foreground">
              Category Icon
            </span>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {SERVICE_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, icon: opt.id }))}
                  className={`flex flex-col items-center gap-1 rounded-[8px] border py-2 text-[11px] font-medium ${
                    form.icon === opt.id
                      ? 'border-brand bg-brand/15 text-accent-text'
                      : 'border-line bg-surface text-secondary hover:text-foreground'
                  }`}
                >
                  <ServiceIcon name={opt.id} className="h-4 w-4" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-[9px] border border-line bg-surface px-3.5 py-2.5 text-[13.5px] font-medium">
            <span>Published on Website</span>
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
              className="h-4 w-4 accent-[#22D3EE]"
            />
          </label>

          <div className="flex justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy disabled:opacity-55"
            >
              {busy ? 'Saving...' : editing ? 'Save Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export default function AdminServicesPage() {
  const { token, refreshData, notify } = useOutletContext()
  const { can } = usePermissions()
  const canDelete = can(PERMISSIONS.SERVICES_DELETE)

  const [activeView, setActiveView] = useState('services')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [categories, setCategories] = useState([])
  const [services, setServices] = useState([])
  const [stats, setStats] = useState({
    totalCategories: 0,
    totalServices: 0,
    publishedServices: 0,
    hiddenServices: 0,
    featuredServices: 0,
    detailPagesCount: 0,
  })

  // Filters & pagination
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [featuredFilter, setFeaturedFilter] = useState('all')
  const [page, setPage] = useState(1)

  // Modals & busy states
  const [svcModalOpen, setSvcModalOpen] = useState(false)
  const [editingSvc, setEditingSvc] = useState(null)
  const [svcForm, setSvcForm] = useState(EMPTY_SERVICE_FORM)
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [editingCat, setEditingCat] = useState(null)
  const [catForm, setCatForm] = useState(EMPTY_CATEGORY_FORM)
  const [saving, setSaving] = useState(false)
  const [rowBusyId, setRowBusyId] = useState('')
  const [draggedId, setDraggedId] = useState('')
  const [dragOverId, setDragOverId] = useState('')
  const [reordering, setReordering] = useState(false)
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    onConfirm: null,
  })
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)

  const reload = useCallback(() => {
    setReloadTick((t) => t + 1)
  }, [])

  useEffect(() => {
    if (!token) return undefined
    let alive = true
    adminServicesApi
      .list(token)
      .then((res) => {
        if (!alive) return
        setError('')
        setCategories(res.categories || [])
        setServices(res.services || [])
        setStats(
          res.stats || {
            totalCategories: 0,
            totalServices: 0,
            publishedServices: 0,
            hiddenServices: 0,
            featuredServices: 0,
            detailPagesCount: 0,
          },
        )
      })
      .catch((err) => {
        if (!alive) return
        setError(err.message || 'Could not load services.')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [token, reloadTick])

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return services.filter((svc) => {
      if (categoryFilter !== 'all' && svc.categoryId !== categoryFilter) return false
      if (statusFilter === 'published' && !svc.published) return false
      if (statusFilter === 'hidden' && svc.published) return false
      if (featuredFilter === 'featured' && !svc.featured) return false
      if (featuredFilter === 'detail' && !svc.hasDetailPage) return false
      if (!q) return true
      return (
        (svc.title || '').toLowerCase().includes(q) ||
        (svc.description || '').toLowerCase().includes(q) ||
        (svc.categoryTitle || '').toLowerCase().includes(q) ||
        (svc.slug || '').toLowerCase().includes(q)
      )
    })
  }, [services, search, categoryFilter, statusFilter, featuredFilter])

  const canReorderServices =
    categoryFilter !== 'all' &&
    !search.trim() &&
    statusFilter === 'all' &&
    featuredFilter === 'all' &&
    filteredServices.length > 1

  const totalPages = Math.max(1, Math.ceil(filteredServices.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleServices = canReorderServices
    ? filteredServices
    : filteredServices.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  // Service CRUD Handlers
  const openAddService = () => {
    setEditingSvc(null)
    const defaultCat = categoryFilter !== 'all' ? categoryFilter : categories[0]?.slug || 'web-development'
    setSvcForm({
      ...EMPTY_SERVICE_FORM,
      categoryId: defaultCat,
      order: services.filter((s) => s.categoryId === defaultCat).length,
    })
    setSvcModalOpen(true)
  }

  const openEditService = (svc) => {
    setEditingSvc(svc)
    setSvcForm({
      title: svc.title || '',
      categoryId: svc.categoryId || categories[0]?.slug || 'web-development',
      icon: svc.icon || 'code',
      description: svc.description || '',
      deliverables: (svc.deliverables || []).join('\n'),
      featured: Boolean(svc.featured),
      published: svc.published !== false,
      order: typeof svc.order === 'number' ? svc.order : 0,
      hasDetailPage: Boolean(svc.hasDetailPage),
      h1: svc.h1 || '',
      heroDescription: svc.heroDescription || '',
      overview: svc.overview || '',
      whatsIncluded: (svc.whatsIncluded || []).join('\n'),
      tools: (svc.tools || []).join(', '),
      seoTitle: svc.seoTitle || '',
      seoDescription: svc.seoDescription || '',
    })
    setSvcModalOpen(true)
  }

  const handleSaveService = async (e) => {
    e.preventDefault()
    if (!token || saving) return
    setSaving(true)
    try {
      if (editingSvc) {
        const res = await adminServicesApi.updateService(token, editingSvc.id, svcForm)
        notify('ok', `Updated "${res.service.title}" — live on website.`)
      } else {
        const res = await adminServicesApi.createService(token, svcForm)
        notify('ok', `Added "${res.service.title}".`)
      }
      broadcastServicesSync()
      setSvcModalOpen(false)
      setEditingSvc(null)
      reload()
      refreshData()
    } catch (err) {
      notify('error', err.message || 'Could not save service.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleServiceField = async (svc, field) => {
    if (!token || rowBusyId) return
    setRowBusyId(svc.id)
    try {
      const nextVal = !svc[field]
      await adminServicesApi.patchService(token, svc.id, { [field]: nextVal })
      broadcastServicesSync()
      reload()
      refreshData()
      notify(
        'ok',
        field === 'published'
          ? nextVal
            ? `Published "${svc.title}".`
            : `Hidden "${svc.title}".`
          : nextVal
            ? `Marked "${svc.title}" as Featured.`
            : `Removed "${svc.title}" from Featured.`,
      )
    } catch (err) {
      notify('error', err.message || 'Update failed.')
    } finally {
      setRowBusyId('')
    }
  }

  const requestDeleteService = (svc) => {
    setConfirmState({
      open: true,
      title: 'Delete Service?',
      description: `Permanently delete "${svc.title}" from ${svc.categoryTitle}? You can also Hide it instead to preserve SEO history.`,
      onConfirm: async () => {
        setDeleteBusy(true)
        try {
          await adminServicesApi.deleteService(token, svc.id)
          broadcastServicesSync()
          setConfirmState((s) => ({ ...s, open: false }))
          reload()
          refreshData()
          notify('ok', `Deleted "${svc.title}".`)
        } catch (err) {
          notify('error', err.message || 'Could not delete service.')
        } finally {
          setDeleteBusy(false)
        }
      },
    })
  }

  // Reorder services within selected category
  const reorderVisibleServices = async (fromIdx, toIdx) => {
    if (!canReorderServices || reordering || fromIdx === toIdx) return
    if (toIdx < 0 || toIdx >= filteredServices.length) return
    const nextGroup = [...filteredServices]
    const [moved] = nextGroup.splice(fromIdx, 1)
    nextGroup.splice(toIdx, 0, moved)

    const orderMap = new Map(nextGroup.map((s, i) => [s.id, i]))
    setServices((prev) =>
      prev
        .map((s) => (orderMap.has(s.id) ? { ...s, order: orderMap.get(s.id) } : s))
        .sort((a, b) => {
          if (a.categoryId === categoryFilter && b.categoryId === categoryFilter) {
            return (a.order ?? 0) - (b.order ?? 0)
          }
          return 0
        }),
    )

    setReordering(true)
    try {
      await adminServicesApi.reorderServices(
        token,
        nextGroup.map((s) => s.id),
      )
      broadcastServicesSync()
      reload()
      notify('ok', 'Service display order saved.')
    } catch (err) {
      reload()
      notify('error', err.message || 'Could not save order.')
    } finally {
      setReordering(false)
    }
  }

  // Category CRUD Handlers
  const openAddCategory = () => {
    setEditingCat(null)
    setCatForm(EMPTY_CATEGORY_FORM)
    setCatModalOpen(true)
  }

  const openEditCategory = (cat) => {
    setEditingCat(cat)
    setCatForm({
      title: cat.title || '',
      shortTitle: cat.shortTitle || '',
      summary: cat.summary || '',
      icon: cat.icon || 'layers',
      contactService: cat.contactService || 'Website & Software Development',
      previewType: cat.previewType || 'image',
      published: cat.published !== false,
    })
    setCatModalOpen(true)
  }

  const handleSaveCategory = async (e) => {
    e.preventDefault()
    if (!token || saving) return
    setSaving(true)
    try {
      if (editingCat) {
        const res = await adminServicesApi.updateCategory(token, editingCat.id, catForm)
        notify('ok', `Updated category "${res.category.title}".`)
      } else {
        const res = await adminServicesApi.createCategory(token, catForm)
        notify('ok', `Created category "${res.category.title}".`)
      }
      broadcastServicesSync()
      setCatModalOpen(false)
      setEditingCat(null)
      reload()
    } catch (err) {
      notify('error', err.message || 'Could not save category.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleCategoryPublish = async (cat) => {
    if (!token || rowBusyId) return
    setRowBusyId(cat.id)
    try {
      const nextPub = !cat.published
      await adminServicesApi.patchCategory(token, cat.id, { published: nextPub })
      broadcastServicesSync()
      reload()
      notify('ok', nextPub ? `Published "${cat.title}".` : `Hidden "${cat.title}".`)
    } catch (err) {
      notify('error', err.message || 'Could not update category.')
    } finally {
      setRowBusyId('')
    }
  }

  const reorderCategoriesList = async (fromIdx, toIdx) => {
    if (reordering || fromIdx === toIdx) return
    if (toIdx < 0 || toIdx >= categories.length) return
    const next = [...categories]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    setCategories(next)
    setReordering(true)
    try {
      await adminServicesApi.reorderCategories(
        token,
        next.map((c) => c.id),
      )
      broadcastServicesSync()
      reload()
      notify('ok', 'Category display order saved.')
    } catch (err) {
      reload()
      notify('error', err.message || 'Could not reorder categories.')
    } finally {
      setReordering(false)
    }
  }

  const requestDeleteCategory = (cat) => {
    setConfirmState({
      open: true,
      title: `Delete "${cat.title}" Category?`,
      description: 'Categories with existing services cannot be deleted until their services are moved.',
      onConfirm: async () => {
        setDeleteBusy(true)
        try {
          await adminServicesApi.deleteCategory(token, cat.id)
          broadcastServicesSync()
          setConfirmState((s) => ({ ...s, open: false }))
          reload()
          notify('ok', `Deleted category "${cat.title}".`)
        } catch (err) {
          setConfirmState((s) => ({ ...s, open: false }))
          notify('error', err.message || 'Could not delete category.')
        } finally {
          setDeleteBusy(false)
        }
      },
    })
  }

  const countsByCategory = useMemo(() => {
    const map = new Map()
    services.forEach((s) => {
      const cur = map.get(s.categoryId) || { total: 0, published: 0 }
      cur.total += 1
      if (s.published) cur.published += 1
      map.set(s.categoryId, cur)
    })
    return map
  }, [services])

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[22px]">
            Services Management
          </h2>
          <p className="mt-0.5 text-[13.5px] text-secondary">
            Manage your service catalog, categories, icons, detail pages, SEO settings, and display order.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[9px] border border-line bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setActiveView('services')}
              className={`h-8 rounded-[7px] px-3 text-[12.5px] font-semibold transition-colors ${
                activeView === 'services'
                  ? 'bg-canvas text-foreground shadow-sm'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              Services ({stats.totalServices})
            </button>
            <button
              type="button"
              onClick={() => setActiveView('categories')}
              className={`h-8 rounded-[7px] px-3 text-[12.5px] font-semibold transition-colors ${
                activeView === 'categories'
                  ? 'bg-canvas text-foreground shadow-sm'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              Categories ({stats.totalCategories})
            </button>
          </div>

          <button
            type="button"
            onClick={activeView === 'categories' ? openAddCategory : openAddService}
            className="inline-flex min-h-[40px] items-center justify-center rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
          >
            {activeView === 'categories' ? '+ Add Category' : '+ Add Service'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <section aria-label="Services summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
            Published Services
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.publishedServices}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
            Categories
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.totalCategories}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
            Featured Services
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.featuredServices}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-400 [html[data-theme='light']_&]:text-amber-700">
            Hidden / Review
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.hiddenServices}
          </p>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-[12px] border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-surface">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="flex animate-pulse items-center gap-4 px-4 py-4">
              <div className="h-9 w-9 rounded-[8px] bg-canvas-subtle" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-48 rounded bg-canvas-subtle" />
                <div className="h-3 w-72 rounded bg-canvas-subtle" />
              </div>
            </div>
          ))}
        </div>
      ) : activeView === 'services' ? (
        <>
          {/* Search & Filters */}
          <section className="space-y-3 rounded-[12px] border border-line bg-surface p-3.5 sm:p-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <div className="sm:col-span-2">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search 87+ services by name or description..."
                  aria-label="Search services"
                  className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3.5 text-[14px] text-foreground outline-none placeholder:text-secondary/70 focus:border-brand"
                />
              </div>

              <select
                aria-label="Filter by service category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value)
                  setPage(1)
                }}
                className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none focus:border-brand"
              >
                <option value="all">All Categories ({categories.length})</option>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.code ? `${cat.code} · ` : ''}{cat.title}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by publication status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                }}
                className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none focus:border-brand"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published Only</option>
                <option value="hidden">Hidden / Review</option>
              </select>

              <select
                aria-label="Filter by highlights"
                value={featuredFilter}
                onChange={(e) => {
                  setFeaturedFilter(e.target.value)
                  setPage(1)
                }}
                className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none focus:border-brand"
              >
                <option value="all">All Services</option>
                <option value="featured">Featured Only</option>
                <option value="detail">With Detail Page</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-[12px] text-secondary">
              <span>
                {canReorderServices
                  ? 'Drag rows by ⠿ or use ↑↓ to set display order within this category.'
                  : 'Tip: Pick a single Category to drag-and-drop reorder services.'}
              </span>
              <span className="tabular-nums">
                Showing <strong className="text-foreground">{visibleServices.length}</strong> of{' '}
                <strong className="text-foreground">{filteredServices.length}</strong>
              </span>
            </div>
          </section>

          {/* Services List (Zero Horizontal Scrollbar on Every Breakpoint) */}
          <div className="divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-surface">
            {visibleServices.length === 0 ? (
              <div className="px-5 py-10 text-center text-[14px] text-secondary">
                No services match your current filters.
              </div>
            ) : (
              visibleServices.map((svc, idx) => {
                const isDragOver = dragOverId === svc.id
                const isDragging = draggedId === svc.id
                const detailPath = svc.hasDetailPage ? `/services/${svc.detailSlug || svc.slug}` : ''

                return (
                  <div
                    key={svc.id}
                    draggable={canReorderServices && !reordering}
                    onDragStart={(e) => {
                      if (!canReorderServices) return
                      setDraggedId(svc.id)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragOver={(e) => {
                      if (!canReorderServices || !draggedId || draggedId === svc.id) return
                      e.preventDefault()
                      if (dragOverId !== svc.id) setDragOverId(svc.id)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      const from = filteredServices.findIndex((s) => s.id === draggedId)
                      const to = filteredServices.findIndex((s) => s.id === svc.id)
                      setDraggedId('')
                      setDragOverId('')
                      if (from !== -1 && to !== -1) reorderVisibleServices(from, to)
                    }}
                    onDragEnd={() => {
                      setDraggedId('')
                      setDragOverId('')
                    }}
                    className={`flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors lg:flex-row lg:items-center ${
                      isDragOver
                        ? 'bg-brand/12 outline outline-2 -outline-offset-2 outline-brand'
                        : 'hover:bg-canvas/40'
                    } ${isDragging ? 'opacity-50' : ''}`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      {canReorderServices && (
                        <span
                          title="Drag to reorder"
                          className="mt-2 hidden cursor-grab text-secondary hover:text-foreground sm:inline-block"
                        >
                          <GripIcon />
                        </span>
                      )}

                      <div className="grid h-9 w-9 shrink-0 place-content-center rounded-[9px] border border-line bg-canvas text-accent-text">
                        <ServiceIcon name={svc.icon} className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-[14.5px] font-bold text-foreground">
                            {svc.title}
                          </h3>
                          <span className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[10.5px] font-medium text-secondary">
                            {svc.categoryTitle}
                          </span>
                          {detailPath && (
                            <a
                              href={detailPath}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-semibold text-accent-text hover:underline"
                            >
                              Detail Page ↗
                            </a>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[13px] text-secondary">
                          {svc.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 lg:shrink-0 lg:justify-end">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <InlineSwitch
                          checked={Boolean(svc.featured)}
                          disabled={rowBusyId === svc.id}
                          activeLabel="Featured"
                          inactiveLabel="Feature"
                          activeTone="brand"
                          onToggle={() => handleToggleServiceField(svc, 'featured')}
                        />
                        <InlineSwitch
                          checked={svc.published !== false}
                          disabled={rowBusyId === svc.id}
                          activeLabel="Published"
                          inactiveLabel="Hidden"
                          activeTone="emerald"
                          onToggle={() => handleToggleServiceField(svc, 'published')}
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        {canReorderServices && (
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0 || reordering}
                              aria-label={`Move ${svc.title} up`}
                              onClick={() => reorderVisibleServices(idx, idx - 1)}
                              className="grid h-7 w-7 place-content-center rounded-[6px] border border-line bg-canvas text-[11px] text-secondary hover:text-foreground disabled:opacity-30"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={idx === filteredServices.length - 1 || reordering}
                              aria-label={`Move ${svc.title} down`}
                              onClick={() => reorderVisibleServices(idx, idx + 1)}
                              className="grid h-7 w-7 place-content-center rounded-[6px] border border-line bg-canvas text-[11px] text-secondary hover:text-foreground disabled:opacity-30"
                            >
                              ↓
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditService(svc)}
                          className="min-h-[32px] rounded-[7px] border border-line-strong px-2.5 text-[12px] font-semibold text-foreground hover:border-brand hover:text-accent-text"
                        >
                          Edit
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => requestDeleteService(svc)}
                            className="min-h-[32px] rounded-[7px] border border-rose-400/35 px-2.5 text-[12px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Pagination */}
          {!canReorderServices && totalPages > 1 && (
            <nav
              aria-label="Services pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-4 py-3 text-[13px]"
            >
              <span className="text-secondary">
                Page <strong className="text-foreground">{safePage}</strong> of{' '}
                <strong className="text-foreground">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-[34px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-foreground disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="min-h-[34px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-foreground disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      ) : (
        /* CATEGORIES MANAGEMENT VIEW */
        <div className="divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-surface">
          {categories.map((cat, idx) => {
            const catCount = countsByCategory.get(cat.slug) || { total: 0, published: 0 }
            const isDragOver = dragOverId === cat.id

            return (
              <div
                key={cat.id}
                draggable={!reordering}
                onDragStart={(e) => {
                  setDraggedId(cat.id)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragOver={(e) => {
                  if (!draggedId || draggedId === cat.id) return
                  e.preventDefault()
                  if (dragOverId !== cat.id) setDragOverId(cat.id)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  const from = categories.findIndex((c) => c.id === draggedId)
                  const to = categories.findIndex((c) => c.id === cat.id)
                  setDraggedId('')
                  setDragOverId('')
                  if (from !== -1 && to !== -1) reorderCategoriesList(from, to)
                }}
                onDragEnd={() => {
                  setDraggedId('')
                  setDragOverId('')
                }}
                className={`flex flex-col justify-between gap-3 px-4 py-4 transition-colors sm:flex-row sm:items-center ${
                  isDragOver
                    ? 'bg-brand/12 outline outline-2 -outline-offset-2 outline-brand'
                    : 'hover:bg-canvas/40'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-2 hidden cursor-grab text-secondary sm:inline-block" title="Drag to reorder">
                    <GripIcon />
                  </span>
                  <div className="grid h-10 w-10 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas text-accent-text">
                    <ServiceIcon name={cat.icon} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold tabular-nums text-accent-text">
                        {cat.code || String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-[15px] font-bold text-foreground">
                        {cat.title}
                      </h3>
                      <span className="rounded border border-line bg-canvas px-2 py-0.5 text-[11px] font-medium text-secondary">
                        {catCount.published} published / {catCount.total} total
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[13px] text-secondary">{cat.summary}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <InlineSwitch
                    checked={cat.published !== false}
                    disabled={rowBusyId === cat.id}
                    activeLabel="Published"
                    inactiveLabel="Hidden"
                    activeTone="emerald"
                    onToggle={() => handleToggleCategoryPublish(cat)}
                  />
                  <div className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0 || reordering}
                      aria-label={`Move ${cat.title} up`}
                      onClick={() => reorderCategoriesList(idx, idx - 1)}
                      className="grid h-7 w-7 place-content-center rounded-[6px] border border-line bg-canvas text-[11px] text-secondary hover:text-foreground disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === categories.length - 1 || reordering}
                      aria-label={`Move ${cat.title} down`}
                      onClick={() => reorderCategoriesList(idx, idx + 1)}
                      className="grid h-7 w-7 place-content-center rounded-[6px] border border-line bg-canvas text-[11px] text-secondary hover:text-foreground disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat.slug)
                      setActiveView('services')
                    }}
                    className="min-h-[32px] rounded-[7px] border border-line px-2.5 text-[12px] font-medium text-accent-text hover:border-brand"
                  >
                    View Services
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="min-h-[32px] rounded-[7px] border border-line-strong px-2.5 text-[12px] font-semibold text-foreground hover:border-brand"
                  >
                    Edit
                  </button>
                  {canDelete && catCount.total === 0 && (
                    <button
                      type="button"
                      onClick={() => requestDeleteCategory(cat)}
                      className="min-h-[32px] rounded-[7px] border border-rose-400/35 px-2.5 text-[12px] font-semibold text-rose-400 hover:bg-rose-500/10"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modals */}
      <ServiceFormModal
        key={editingSvc?.id || (svcModalOpen ? 'new-svc' : 'closed-svc')}
        open={svcModalOpen}
        editing={editingSvc}
        categories={categories}
        form={svcForm}
        setForm={setSvcForm}
        busy={saving}
        onSubmit={handleSaveService}
        onClose={() => {
          setSvcModalOpen(false)
          setEditingSvc(null)
        }}
      />

      <CategoryFormModal
        key={editingCat?.id || (catModalOpen ? 'new-cat' : 'closed-cat')}
        open={catModalOpen}
        editing={editingCat}
        form={catForm}
        setForm={setCatForm}
        busy={saving}
        onSubmit={handleSaveCategory}
        onClose={() => {
          setCatModalOpen(false)
          setEditingCat(null)
        }}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel="Delete"
        tone="danger"
        busy={deleteBusy}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
