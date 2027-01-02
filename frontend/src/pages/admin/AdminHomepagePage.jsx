import { useEffect, useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { adminSiteConfigApi, broadcastSiteSync } from '../../services/adminCmsApi.js'
import { adminProjectsApi } from '../../services/adminProjectsApi.js'
import { adminServicesApi } from '../../services/adminServicesApi.js'
import {
  WORD_LIMITS,
  adminInputCls,
  countWords,
  limitWords,
  wordCountTone,
} from './adminUtils.js'
import { PERMISSIONS, ViewOnlyBadge, usePermissions } from './permissions/index.js'

const SECTION_TOGGLES = [
  { key: 'hero', label: 'Hero & Project Slider', desc: 'Main headline, CTA buttons, and desktop/mobile showcase' },
  { key: 'featuredWork', label: 'Featured Work', desc: 'Selected portfolio projects grid above the fold' },
  { key: 'services', label: 'Services Overview', desc: 'Interactive core services preview with category links' },
  { key: 'industries', label: 'Industries We Serve', desc: 'Featured business sectors carousel/cards' },
  { key: 'process', label: 'Working Process', desc: 'How Syed Ahmad Digital plans, builds, and ships' },
  { key: 'about', label: 'About Section', desc: 'Founder introduction and studio story' },
  { key: 'faq', label: 'Frequently Asked Questions', desc: 'Common business and technical questions' },
  { key: 'contact', label: 'Contact & Consultation Form', desc: 'Direct inquiry form and WhatsApp/email actions' },
]

const ROUTE_SUGGESTIONS = [
  '/contact',
  '/work',
  '/services',
  '/ai-automation',
  '/about',
  '/industries',
  '/blog',
]

function ToggleSwitch({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
        checked ? 'border-brand bg-brand' : 'border-line-strong bg-canvas'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full transition-transform ${
          checked ? 'translate-x-5.5 bg-navy' : 'translate-x-1 bg-secondary'
        }`}
      />
    </button>
  )
}

export default function AdminHomepagePage() {
  const { token, notify, refreshData } = useOutletContext()
  const { can } = usePermissions()
  const canFeatureProjects = can(PERMISSIONS.PROJECTS_FEATURE)
  const [activeTab, setActiveTab] = useState('hero')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyKey, setBusyKey] = useState('')

  const [homepage, setHomepage] = useState(null)
  const [projects, setProjects] = useState([])
  const [services, setServices] = useState([])
  const [serviceSearch, setServiceSearch] = useState('')

  useEffect(() => {
    if (!token) return undefined
    let active = true
    Promise.all([
      adminSiteConfigApi.get(token),
      adminProjectsApi.list(token, { limit: 100 }),
      adminServicesApi.list(token),
    ])
      .then(([cfgRes, projRes, svcRes]) => {
        if (!active) return
        setHomepage(cfgRes.config?.homepage || null)
        setProjects(projRes.projects || [])
        setServices(svcRes.services || [])
      })
      .catch((err) => {
        if (!active) return
        notify('error', err.message || 'Could not load homepage configuration.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, notify])

  const handleSaveConfig = async (e) => {
    e?.preventDefault?.()
    if (!token || !homepage || saving) return
    setSaving(true)
    try {
      const res = await adminSiteConfigApi.update(token, { homepage })
      setHomepage(res.config.homepage)
      broadcastSiteSync('sa-site-config-sync')
      await refreshData()
      notify('ok', 'Homepage changes saved and synced to the live website.')
    } catch (err) {
      notify('error', err.message || 'Could not save homepage settings.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleSection = async (secKey, secLabel) => {
    if (!token || !homepage || busyKey) return
    const nextEnabled = !(homepage.sections?.[secKey] !== false)
    const prevHomepage = homepage
    const nextHomepage = {
      ...homepage,
      sections: {
        ...(homepage.sections || {}),
        [secKey]: nextEnabled,
      },
    }
    setHomepage(nextHomepage)
    setBusyKey(`sec-${secKey}`)
    try {
      const res = await adminSiteConfigApi.update(token, { homepage: nextHomepage })
      setHomepage(res.config.homepage)
      broadcastSiteSync('sa-site-config-sync')
      notify('ok', `${secLabel} is now ${nextEnabled ? 'visible' : 'hidden'} on the homepage.`)
    } catch (err) {
      setHomepage(prevHomepage)
      notify('error', err.message || 'Could not update section visibility.')
    } finally {
      setBusyKey('')
    }
  }

  const toggleProjectFlag = async (project, field) => {
    if (!token || busyKey) return
    const key = `proj-${project.id}-${field}`
    setBusyKey(key)
    const nextValue = !project[field]
    try {
      await adminProjectsApi.patch(token, project.id, { [field]: nextValue })
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, [field]: nextValue } : p)),
      )
      broadcastSiteSync('sa-projects-sync')
      notify(
        'ok',
        field === 'showInHeroSlider'
          ? `${project.title} ${nextValue ? 'added to' : 'removed from'} Hero Slider.`
          : `${project.title} ${nextValue ? 'added to' : 'removed from'} Featured Projects.`,
      )
    } catch (err) {
      notify('error', err.message || 'Could not update project placement.')
    } finally {
      setBusyKey('')
    }
  }

  const toggleServiceFeatured = async (service) => {
    if (!token || busyKey) return
    const key = `svc-${service.id}`
    setBusyKey(key)
    const nextValue = !service.featured
    try {
      await adminServicesApi.patchService(token, service.id, { featured: nextValue })
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, featured: nextValue } : s)),
      )
      broadcastSiteSync('sa-services-sync')
      notify(
        'ok',
        `${service.name} ${nextValue ? 'marked as Featured' : 'removed from Featured Services'}.`,
      )
    } catch (err) {
      notify('error', err.message || 'Could not update featured service.')
    } finally {
      setBusyKey('')
    }
  }

  const heroSliderCount = useMemo(
    () => projects.filter((p) => p.showInHeroSlider && p.status !== 'archived').length,
    [projects],
  )
  const featuredProjectCount = useMemo(
    () => projects.filter((p) => p.featured && p.status !== 'archived').length,
    [projects],
  )
  const featuredServicesCount = useMemo(
    () => services.filter((s) => s.featured && s.published !== false).length,
    [services],
  )
  const visibleSectionsCount = useMemo(() => {
    if (!homepage?.sections) return 8
    return SECTION_TOGGLES.filter((s) => homepage.sections[s.key] !== false).length
  }, [homepage])

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase()
    const list = services.filter((s) => s.published !== false)
    const sorted = [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
    if (!q) return sorted.slice(0, 36)
    return sorted.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.categoryTitle || '').toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q),
    )
  }, [services, serviceSearch])

  if (loading || !homepage) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-[14px] border border-line bg-surface" />
        <div className="h-64 animate-pulse rounded-[14px] border border-line bg-surface" />
      </div>
    )
  }

  const TABS = [
    { id: 'hero', label: 'Hero & CTAs' },
    { id: 'showcase', label: 'Projects & Services' },
    { id: 'about', label: 'About Section' },
    { id: 'sections', label: `Show / Hide (${visibleSectionsCount}/8)` },
  ]

  return (
    <div className="space-y-6">
      {/* Header + Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[14px] text-secondary">
            Control hero copy, CTA destinations, slider showcase, featured work, services, and homepage section visibility.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-line-strong px-3.5 text-[13px] font-medium text-foreground hover:bg-surface"
          >
            Preview Live Site ↗
          </Link>
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="inline-flex min-h-[40px] items-center justify-center rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Hero Slider</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{heroSliderCount}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Featured Work</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{featuredProjectCount}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Featured Services</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-accent-text tabular-nums">{featuredServicesCount}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Visible Sections</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{visibleSectionsCount} / 8</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`min-h-[38px] rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors ${
              activeTab === t.id
                ? 'bg-brand text-navy'
                : 'border border-line bg-surface text-secondary hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: HERO & CTAs */}
      {activeTab === 'hero' && (
        <form onSubmit={handleSaveConfig} className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div>
            <h2 className="font-display text-[17px] font-bold text-foreground">Hero Headline &amp; Copy</h2>
            <p className="mt-0.5 text-[13px] text-secondary">
              Changes appear immediately on the public homepage hero section.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="hp-eyebrow" className="mb-1 block text-[13px] font-medium text-foreground">
                Small Top Label (Eyebrow)
              </label>
              <input
                id="hp-eyebrow"
                type="text"
                value={homepage.heroEyebrow || ''}
                onChange={(e) => setHomepage((h) => ({ ...h, heroEyebrow: e.target.value }))}
                className={adminInputCls}
                placeholder="Web Development · Design · AI Automation"
              />
            </div>

            <div>
              <label htmlFor="hp-line1" className="mb-1 block text-[13px] font-medium text-foreground">
                Heading Line 1
              </label>
              <input
                id="hp-line1"
                type="text"
                value={homepage.heroHeadingLine1 || ''}
                onChange={(e) => setHomepage((h) => ({ ...h, heroHeadingLine1: e.target.value }))}
                className={adminInputCls}
                placeholder="Digital experiences."
              />
            </div>

            <div>
              <label htmlFor="hp-line2" className="mb-1 block text-[13px] font-medium text-foreground">
                Heading Line 2 (Accent Emphasis)
              </label>
              <input
                id="hp-line2"
                type="text"
                value={homepage.heroHeadingLine2 || ''}
                onChange={(e) => setHomepage((h) => ({ ...h, heroHeadingLine2: e.target.value }))}
                className={adminInputCls}
                placeholder="Smarter automation."
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="hp-line3" className="mb-1 block text-[13px] font-medium text-foreground">
                Heading Line 3
              </label>
              <input
                id="hp-line3"
                type="text"
                value={homepage.heroHeadingLine3 || ''}
                onChange={(e) => setHomepage((h) => ({ ...h, heroHeadingLine3: e.target.value }))}
                className={adminInputCls}
                placeholder="Real business growth."
              />
            </div>

            <div className="sm:col-span-2">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="hp-desc" className="text-[13px] font-medium text-foreground">
                  Hero Supporting Description
                </label>
                <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(homepage.heroDescription), WORD_LIMITS.heroDesc)}`}>
                  {countWords(homepage.heroDescription)} / {WORD_LIMITS.heroDesc} words
                </span>
              </div>
              <textarea
                id="hp-desc"
                rows={3}
                value={homepage.heroDescription || ''}
                onChange={(e) =>
                  setHomepage((h) => ({
                    ...h,
                    heroDescription: limitWords(e.target.value, WORD_LIMITS.heroDesc),
                  }))
                }
                className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
              />
            </div>
          </div>

          <div className="border-t border-line pt-5">
            <h3 className="font-display text-[15.5px] font-bold text-foreground">Call-to-Action Buttons</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="hp-cta1-label" className="mb-1 block text-[13px] font-medium text-foreground">
                  Primary Button Text
                </label>
                <input
                  id="hp-cta1-label"
                  type="text"
                  value={homepage.primaryCtaLabel || ''}
                  onChange={(e) => setHomepage((h) => ({ ...h, primaryCtaLabel: e.target.value }))}
                  className={adminInputCls}
                />
              </div>
              <div>
                <label htmlFor="hp-cta1-to" className="mb-1 block text-[13px] font-medium text-foreground">
                  Primary Button Link
                </label>
                <input
                  id="hp-cta1-to"
                  type="text"
                  list="hp-route-suggestions"
                  value={homepage.primaryCtaTo || ''}
                  onChange={(e) => setHomepage((h) => ({ ...h, primaryCtaTo: e.target.value }))}
                  className={adminInputCls}
                  placeholder="/contact"
                />
              </div>
              <div>
                <label htmlFor="hp-cta2-label" className="mb-1 block text-[13px] font-medium text-foreground">
                  Secondary Button Text
                </label>
                <input
                  id="hp-cta2-label"
                  type="text"
                  value={homepage.secondaryCtaLabel || ''}
                  onChange={(e) => setHomepage((h) => ({ ...h, secondaryCtaLabel: e.target.value }))}
                  className={adminInputCls}
                />
              </div>
              <div>
                <label htmlFor="hp-cta2-to" className="mb-1 block text-[13px] font-medium text-foreground">
                  Secondary Button Link
                </label>
                <input
                  id="hp-cta2-to"
                  type="text"
                  list="hp-route-suggestions"
                  value={homepage.secondaryCtaTo || ''}
                  onChange={(e) => setHomepage((h) => ({ ...h, secondaryCtaTo: e.target.value }))}
                  className={adminInputCls}
                  placeholder="/work"
                />
              </div>
            </div>
            <datalist id="hp-route-suggestions">
              {ROUTE_SUGGESTIONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save Hero & CTAs'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: PROJECTS & SERVICES SELECTORS */}
      {activeTab === 'showcase' && (
        <div className="space-y-6">
          {/* Hero Slider & Featured Projects */}
          <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-[17px] font-bold text-foreground">
                    Hero Slider &amp; Featured Work Projects
                  </h2>
                  {!canFeatureProjects && <ViewOnlyBadge />}
                </div>
                <p className="mt-0.5 text-[13px] text-secondary">
                  {canFeatureProjects
                    ? 'Toggle which published projects appear in the Hero device slider and the Homepage Featured Work grid. Changes sync immediately.'
                    : 'Displays which projects are currently featured in the Hero Slider and Homepage Featured Work grid.'}
                </p>
              </div>
              <Link to="/admin/projects" className="text-[13px] font-semibold text-accent-text hover:underline">
                Manage All Projects →
              </Link>
            </div>

            {projects.length === 0 ? (
              <p className="mt-4 text-[14px] text-secondary">No projects found in the database yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-canvas/40">
                {projects.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 p-3.5 sm:px-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {p.desktopImage || p.coverImage ? (
                        <img
                          src={p.desktopImage || p.coverImage}
                          alt={p.title}
                          className="h-11 w-16 shrink-0 rounded-[7px] border border-line object-cover"
                        />
                      ) : (
                        <div className="grid h-11 w-16 shrink-0 place-content-center rounded-[7px] border border-line bg-surface text-[11px] text-secondary">
                          No img
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[14px] text-foreground">{p.title}</p>
                        <p className="truncate text-[12px] text-secondary">
                          {p.category} · <span className="capitalize">{p.status || 'published'}</span>
                        </p>
                      </div>
                    </div>

                    {canFeatureProjects ? (
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-foreground">
                          <ToggleSwitch
                            checked={Boolean(p.showInHeroSlider)}
                            disabled={busyKey === `proj-${p.id}-showInHeroSlider`}
                            onChange={() => toggleProjectFlag(p, 'showInHeroSlider')}
                            label={`Show ${p.title} in Hero Slider`}
                          />
                          <span>Hero Slider</span>
                        </label>

                        <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-foreground">
                          <ToggleSwitch
                            checked={Boolean(p.featured)}
                            disabled={busyKey === `proj-${p.id}-featured`}
                            onChange={() => toggleProjectFlag(p, 'featured')}
                            label={`Feature ${p.title} on Homepage`}
                          />
                          <span>Featured Work</span>
                        </label>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-semibold">
                        {p.showInHeroSlider && (
                          <span className="rounded-full border border-indigo-400/35 bg-indigo-500/10 px-2.5 py-0.5 text-indigo-300 [html[data-theme='light']_&]:text-indigo-800">
                            Hero Slider
                          </span>
                        )}
                        {p.featured && (
                          <span className="rounded-full border border-brand/35 bg-brand/10 px-2.5 py-0.5 text-accent-text">
                            Featured Work
                          </span>
                        )}
                        {!p.showInHeroSlider && !p.featured && (
                          <span className="text-secondary">Standard</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Featured Services Picker */}
          <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-bold text-foreground">
                  Featured Services
                </h2>
                <p className="mt-0.5 text-[13px] text-secondary">
                  Select priority services to highlight across your agency showcase ({featuredServicesCount} currently featured).
                </p>
              </div>
              <Link to="/admin/services" className="text-[13px] font-semibold text-accent-text hover:underline">
                Manage All Services →
              </Link>
            </div>

            <div className="mt-4">
              <input
                type="search"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Search any of your 87+ services by name or category..."
                className={adminInputCls}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredServices.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-3 rounded-[10px] border px-3.5 py-2.5 transition-colors ${
                    s.featured ? 'border-brand/60 bg-brand/8' : 'border-line bg-canvas/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-foreground">{s.name}</p>
                    <p className="truncate text-[11.5px] text-secondary">{s.categoryTitle || s.categoryKey}</p>
                  </div>
                  <ToggleSwitch
                    checked={Boolean(s.featured)}
                    disabled={busyKey === `svc-${s.id}`}
                    onChange={() => toggleServiceFeatured(s)}
                    label={`Feature ${s.name}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ABOUT SECTION */}
      {activeTab === 'about' && (
        <form onSubmit={handleSaveConfig} className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div>
            <h2 className="font-display text-[17px] font-bold text-foreground">Homepage About Section</h2>
            <p className="mt-0.5 text-[13px] text-secondary">
              Customize the studio introduction displayed on the homepage.
            </p>
          </div>

          <div>
            <label htmlFor="hp-about-eyebrow" className="mb-1 block text-[13px] font-medium text-foreground">
              Section Label
            </label>
            <input
              id="hp-about-eyebrow"
              type="text"
              value={homepage.aboutEyebrow || ''}
              onChange={(e) => setHomepage((h) => ({ ...h, aboutEyebrow: e.target.value }))}
              className={adminInputCls}
            />
          </div>

          <div>
            <label htmlFor="hp-about-heading" className="mb-1 block text-[13px] font-medium text-foreground">
              About Heading
            </label>
            <input
              id="hp-about-heading"
              type="text"
              value={homepage.aboutHeading || ''}
              onChange={(e) => setHomepage((h) => ({ ...h, aboutHeading: e.target.value }))}
              className={adminInputCls}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="hp-about-desc" className="text-[13px] font-medium text-foreground">
                About Description
              </label>
              <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(homepage.aboutDescription), WORD_LIMITS.aboutDesc)}`}>
                {countWords(homepage.aboutDescription)} / {WORD_LIMITS.aboutDesc} words
              </span>
            </div>
            <textarea
              id="hp-about-desc"
              rows={4}
              value={homepage.aboutDescription || ''}
              onChange={(e) =>
                setHomepage((h) => ({
                  ...h,
                  aboutDescription: limitWords(e.target.value, WORD_LIMITS.aboutDesc),
                }))
              }
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] leading-relaxed text-foreground outline-none focus:border-brand"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save About Content'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: SECTION SHOW / HIDE */}
      {activeTab === 'sections' && (
        <div className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-bold text-foreground">
                Homepage Sections Visibility
              </h2>
              <p className="mt-0.5 text-[13px] text-secondary">
                Show or hide any section on your homepage without deleting its data.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveConfig}
              disabled={saving}
              className="inline-flex min-h-[40px] items-center justify-center rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save Visibility'}
            </button>
          </div>

          <div className="divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-canvas/40">
            {SECTION_TOGGLES.map((sec) => {
              const enabled = homepage.sections?.[sec.key] !== false
              return (
                <div key={sec.key} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-foreground">{sec.label}</p>
                    <p className="text-[12.5px] text-secondary">{sec.desc}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-[11.5px] font-semibold ${enabled ? 'text-emerald-400' : 'text-secondary'}`}>
                      {enabled ? 'Visible' : 'Hidden'}
                    </span>
                    <ToggleSwitch
                      checked={enabled}
                      disabled={busyKey === `sec-${sec.key}`}
                      label={`Toggle ${sec.label}`}
                      onChange={() => handleToggleSection(sec.key, sec.label)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
