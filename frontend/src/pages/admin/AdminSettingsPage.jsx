import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { adminMediaApi, adminSiteConfigApi, broadcastSiteSync } from '../../services/adminCmsApi.js'
import {
  WORD_LIMITS,
  adminInputCls,
  countWords,
  limitWords,
  prepareImageForUpload,
  wordCountTone,
} from './adminUtils.js'
import RichTextEditor from './blogs/RichTextEditor.jsx'
import {
  PERMISSIONS,
  ProtectedAction,
  ReadOnlyField,
  ReadOnlySection,
  ViewOnlyBadge,
  usePermissions,
} from './permissions/index.js'

const SOCIAL_FIELDS = [
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://www.linkedin.com/in/...' },
  { key: 'github', label: 'GitHub', placeholder: 'https://github.com/...' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/...' },
  { key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/...' },
  { key: 'twitter', label: 'X (Twitter)', placeholder: 'https://x.com/...' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/...' },
]

const LEGAL_PAGES = [
  { key: 'privacyPolicy', label: 'Privacy Policy', path: '/privacy-policy' },
  { key: 'termsAndConditions', label: 'Terms & Conditions', path: '/terms-and-conditions' },
  { key: 'cookiePolicy', label: 'Cookie Policy', path: '/cookie-policy' },
]

function SettingsIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  )
}

function BrandIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 12h8M12 8v8" />
    </svg>
  )
}

function GlobeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18" />
    </svg>
  )
}

function WrenchIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
    </svg>
  )
}

function DocIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </svg>
  )
}

export default function AdminSettingsPage() {
  const { token, refreshData, notify } = useOutletContext()
  const { can } = usePermissions()
  const canEditSettings = can(PERMISSIONS.SETTINGS_WRITE)
  const [activeTab, setActiveTab] = useState('brand') // 'brand' | 'socials' | 'maintenance' | 'legal'
  const [activeLegalKey, setActiveLegalKey] = useState('privacyPolicy')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingField, setUploadingField] = useState('')

  const [settings, setSettings] = useState(null)
  const [legal, setLegal] = useState(null)

  useEffect(() => {
    if (!token) return undefined
    let active = true
    adminSiteConfigApi
      .get(token)
      .then((res) => {
        if (!active) return
        setSettings(res.config?.settings || null)
        setLegal(res.config?.legal || null)
      })
      .catch((err) => {
        if (active) notify('error', err.message || 'Could not load website settings.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, notify])

  const handleToggleMaintenance = async () => {
    if (!canEditSettings) {
      notify('error', 'Only Super Admin or Co-Founder can change maintenance mode.')
      return
    }
    if (!token || !settings || saving) return
    const nextValue = !settings.maintenanceMode
    const nextSettings = { ...settings, maintenanceMode: nextValue }
    setSettings(nextSettings)
    setSaving(true)
    try {
      const res = await adminSiteConfigApi.update(token, { settings: nextSettings })
      setSettings(res.config.settings)
      broadcastSiteSync('sa-site-config-sync', res.config)
      await refreshData()
      notify(
        'ok',
        nextValue
          ? 'Maintenance Mode enabled. Public visitors will see the maintenance screen.'
          : 'Maintenance Mode disabled. Your website is now live.',
      )
    } catch (err) {
      setSettings(settings)
      notify('error', err.message || 'Could not update maintenance mode.')
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async (e) => {
    e?.preventDefault?.()
    if (!canEditSettings) {
      notify('error', 'Only Super Admin or Co-Founder can modify website settings or legal pages.')
      return
    }
    if (!token || !settings || saving) return
    setSaving(true)
    try {
      const payload = activeTab === 'legal' ? { legal } : { settings }
      const res = await adminSiteConfigApi.update(token, payload)
      setSettings(res.config.settings)
      setLegal(res.config.legal)
      broadcastSiteSync('sa-site-config-sync', res.config)
      await refreshData()
      notify('ok', activeTab === 'legal' ? 'Legal pages updated.' : 'Website settings saved and synced live.')
    } catch (err) {
      notify('error', err.message || 'Could not save settings.')
    } finally {
      setSaving(false)
    }
  }

  const handleBrandUpload = async (field, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    setUploadingField(field)
    try {
      const dataUrl = await prepareImageForUpload(file, field === 'favicon' ? 256 : 512)
      const res = await adminMediaApi.upload(token, {
        file: dataUrl,
        folder: 'syed-ahmad-digital/brand',
        originalName: file.name,
        altText: field === 'logo' ? 'Agency Logo' : 'Website Favicon',
      })
      setSettings((s) => ({ ...s, [field]: res.media.url }))
      notify('ok', field === 'logo' ? 'Logo uploaded. Click Save Changes to publish.' : 'Favicon uploaded. Click Save Changes to publish.')
    } catch (err) {
      notify('error', err.message || 'Upload failed.')
    } finally {
      setUploadingField('')
    }
  }

  const activeSocialCount = settings?.socials
    ? SOCIAL_FIELDS.filter((f) => Boolean(settings.socials[f.key]?.trim())).length
    : 0

  if (loading || !settings || !legal) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-[14px] border border-line bg-surface" />
        <div className="h-72 animate-pulse rounded-[14px] border border-line bg-surface" />
      </div>
    )
  }

  const TABS = [
    { id: 'brand', label: 'Brand & Contact', icon: <BrandIcon /> },
    { id: 'socials', label: 'Social Links', count: activeSocialCount, icon: <GlobeIcon /> },
    { id: 'maintenance', label: 'Maintenance Mode', activeAlert: Boolean(settings.maintenanceMode), icon: <WrenchIcon /> },
    { id: 'legal', label: 'Legal Pages', icon: <DocIcon /> },
  ]

  const currentLegal = legal[activeLegalKey] || {
    title: '',
    subtitle: '',
    lastUpdated: '',
    published: false,
    content: '',
  }

  const updateCurrentLegal = (patch) => {
    setLegal((prev) => ({
      ...prev,
      [activeLegalKey]: {
        ...(prev[activeLegalKey] || {}),
        ...patch,
      },
    }))
  }

  return (
    <div className="space-y-6">
      {/* Executive Header Card */}
      <section className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-content-center rounded-[11px] border border-brand/30 bg-brand/12 text-accent-text">
              <SettingsIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-[19px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[21px]">
                Website Settings &amp; Branding
              </h2>
              <p className="mt-0.5 text-[13.5px] text-secondary">
                Manage agency identity, contact channels, social profiles, maintenance mode, and legal policies.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!canEditSettings && <ViewOnlyBadge />}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold ${
                settings.maintenanceMode
                  ? 'border-amber-400/40 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
                  : 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  settings.maintenanceMode ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
              <span>{settings.maintenanceMode ? 'Maintenance ON' : 'Website Live'}</span>
            </span>

            <ProtectedAction permission={PERMISSIONS.SETTINGS_WRITE}>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex min-h-[38px] items-center justify-center rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </ProtectedAction>
          </div>
        </div>
      </section>

      {/* Modern Segmented Icon Tabs */}
      <div
        role="tablist"
        aria-label="Website settings sections"
        className="flex flex-wrap gap-1.5 rounded-[12px] border border-line bg-surface/80 p-1.5"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[36px] items-center gap-2 rounded-[8px] px-3.5 text-[13px] font-medium transition-all duration-150 ${
                active
                  ? 'bg-[#22D3EE]/[0.12] text-foreground ring-1 ring-[#22D3EE]/30 [html[data-theme="light"]_&]:bg-[#08647C]/[0.10] [html[data-theme="light"]_&]:ring-[#08647C]/25'
                  : 'text-secondary hover:bg-canvas-subtle hover:text-foreground'
              }`}
            >
              <span className={active ? 'text-accent-text' : 'text-secondary'}>{tab.icon}</span>
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                    active ? 'bg-[#22D3EE]/15 text-accent-text' : 'bg-canvas-subtle text-secondary'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {tab.activeAlert && (
                <span
                  className="h-2 w-2 rounded-full bg-amber-400"
                  aria-label="Active"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* TAB 1: BRAND & CONTACT */}
      {activeTab === 'brand' && (
        <div className="space-y-6">
          {/* Card 1: Agency Identity & Visual Assets */}
          <ReadOnlySection
            permission={PERMISSIONS.SETTINGS_WRITE}
            title="Agency Identity"
            description="Controls your brand name, navbar logo, and browser tab favicon across the live site."
            readOnly={
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ReadOnlyField label="Agency Full Name" value={settings.agencyName} />
                <ReadOnlyField label="Navbar Brand Name" value={settings.shortName} />

                <div className="rounded-[11px] border border-line bg-canvas/55 p-3.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
                    Agency Logo
                  </span>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas-subtle p-1.5">
                      <img
                        src={settings.logo || '/sa-logo.png'}
                        alt="Agency logo"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="text-[12px] text-secondary">
                      <p className="font-semibold text-foreground">Primary Mark</p>
                      <p>Active brand logo</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[11px] border border-line bg-canvas/55 p-3.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
                    Browser Favicon
                  </span>
                  <div className="mt-2.5 flex items-center gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas-subtle p-2">
                      <img
                        src={settings.favicon || '/sa-logo.png'}
                        alt="Browser favicon"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="text-[12px] text-secondary">
                      <p className="font-semibold text-foreground">Tab Icon</p>
                      <p>Active browser favicon</p>
                    </div>
                  </div>
                </div>
              </div>
            }
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-agency-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Agency Full Name
                </label>
                <input
                  id="set-agency-name"
                  type="text"
                  value={settings.agencyName || ''}
                  onChange={(e) => setSettings((s) => ({ ...s, agencyName: e.target.value }))}
                  className={adminInputCls}
                />
              </div>

              <div>
                <label htmlFor="set-short-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Navbar Brand Name
                </label>
                <input
                  id="set-short-name"
                  type="text"
                  value={settings.shortName || ''}
                  onChange={(e) => setSettings((s) => ({ ...s, shortName: e.target.value }))}
                  className={adminInputCls}
                />
              </div>

              {/* Logo Upload Card */}
              <div className="rounded-[11px] border border-line bg-canvas/60 p-3.5">
                <span className="block text-[12px] font-semibold uppercase tracking-wider text-secondary">
                  Agency Logo
                </span>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas-subtle p-1.5">
                      <img
                        src={settings.logo || '/sa-logo.png'}
                        alt="Agency logo"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="text-[12px] text-secondary">
                      <p className="font-semibold text-foreground">Primary Mark</p>
                      <p>PNG / WebP · 512×512</p>
                    </div>
                  </div>
                  <label className="inline-flex h-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] bg-brand px-3.5 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2]">
                    <span>{uploadingField === 'logo' ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => handleBrandUpload('logo', e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {/* Favicon Upload Card */}
              <div className="rounded-[11px] border border-line bg-canvas/60 p-3.5">
                <span className="block text-[12px] font-semibold uppercase tracking-wider text-secondary">
                  Browser Favicon
                </span>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-12 w-12 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas-subtle p-2">
                      <img
                        src={settings.favicon || '/sa-logo.png'}
                        alt="Browser favicon"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="text-[12px] text-secondary">
                      <p className="font-semibold text-foreground">Tab Icon</p>
                      <p>Square · 256×256</p>
                    </div>
                  </div>
                  <label className="inline-flex h-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-line-strong bg-surface px-3.5 text-[12.5px] font-semibold text-foreground hover:border-brand">
                    <span>{uploadingField === 'favicon' ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => handleBrandUpload('favicon', e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>
          </ReadOnlySection>

          {/* Card 2: Contact Details & Hours */}
          <ReadOnlySection
            permission={PERMISSIONS.SETTINGS_WRITE}
            title="Contact Channels & Office"
            description="Displayed in the footer, consultation pages, and maintenance notice."
            readOnly={
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ReadOnlyField label="WhatsApp Number" value={settings.whatsappNumber} />
                <ReadOnlyField label="Business Email" value={settings.email} />
                <ReadOnlyField label="Office Address / Location" value={settings.officeAddress} />
                <ReadOnlyField label="Working Hours" value={settings.workingHours} />
              </div>
            }
          >
            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="set-whatsapp" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    WhatsApp Number
                  </label>
                  <input
                    id="set-whatsapp"
                    type="text"
                    value={settings.whatsappNumber || ''}
                    onChange={(e) => setSettings((s) => ({ ...s, whatsappNumber: e.target.value }))}
                    placeholder="+92 318 6887951"
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <label htmlFor="set-email" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Business Email
                  </label>
                  <input
                    id="set-email"
                    type="email"
                    value={settings.email || ''}
                    onChange={(e) => setSettings((s) => ({ ...s, email: e.target.value }))}
                    placeholder="syedahmaddigital@gmail.com"
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <label htmlFor="set-address" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Office Address / Location
                  </label>
                  <input
                    id="set-address"
                    type="text"
                    value={settings.officeAddress || ''}
                    onChange={(e) => setSettings((s) => ({ ...s, officeAddress: e.target.value }))}
                    placeholder="Multan, Pakistan"
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <label htmlFor="set-hours" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Working Hours
                  </label>
                  <input
                    id="set-hours"
                    type="text"
                    value={settings.workingHours || ''}
                    onChange={(e) => setSettings((s) => ({ ...s, workingHours: e.target.value }))}
                    placeholder="Mon – Sat · 10:00 AM – 8:00 PM (PKT)"
                    className={adminInputCls}
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-line pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {saving ? 'Saving...' : 'Save Brand & Contact Settings'}
                </button>
              </div>
            </form>
          </ReadOnlySection>
        </div>
      )}

      {/* TAB 2: SOCIAL MEDIA LINKS */}
      {activeTab === 'socials' && (
        <ReadOnlySection
          permission={PERMISSIONS.SETTINGS_WRITE}
          title="Social Media Profiles"
          description="Connected profiles appear in your website footer. Leave any unused platform empty to hide it."
          headerRight={
            <span className="rounded-md border border-line bg-canvas px-2.5 py-1 text-[12px] font-semibold text-secondary">
              {activeSocialCount} / {SOCIAL_FIELDS.length} connected
            </span>
          }
          readOnly={
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {SOCIAL_FIELDS.map((item) => {
                const val = settings.socials?.[item.key] || ''
                return (
                  <ReadOnlyField
                    key={item.key}
                    label={item.label}
                    value={val}
                    href={val.trim() ? val : ''}
                    emptyText="Not connected"
                  />
                )
              })}
            </div>
          }
        >
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SOCIAL_FIELDS.map((item) => {
                const val = settings.socials?.[item.key] || ''
                return (
                  <div key={item.key} className="rounded-[11px] border border-line bg-canvas/50 p-3.5">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label htmlFor={`social-${item.key}`} className="text-[12.5px] font-semibold text-foreground">
                        {item.label}
                      </label>
                      {val.trim() && (
                        <a
                          href={val}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11.5px] font-semibold text-accent-text hover:underline"
                        >
                          Test ↗
                        </a>
                      )}
                    </div>
                    <input
                      id={`social-${item.key}`}
                      type="url"
                      value={val}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          socials: { ...(s.socials || {}), [item.key]: e.target.value },
                        }))
                      }
                      placeholder={item.placeholder}
                      className={adminInputCls}
                    />
                  </div>
                )
              })}
            </div>

            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {saving ? 'Saving...' : 'Save Social Links'}
              </button>
            </div>
          </form>
        </ReadOnlySection>
      )}

      {/* TAB 3: MAINTENANCE MODE WITH LIVE MINI PREVIEW */}
      {activeTab === 'maintenance' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <ReadOnlySection
            permission={PERMISSIONS.SETTINGS_WRITE}
            title="Public Maintenance Mode"
            description="Controls whether public visitors see a scheduled maintenance screen while /admin stays accessible."
            className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-7"
            readOnly={
              <div className="space-y-4">
                <div
                  className={`flex items-center justify-between gap-3 rounded-[11px] border px-4 py-3.5 ${
                    settings.maintenanceMode
                      ? 'border-amber-400/40 bg-amber-500/10'
                      : 'border-emerald-400/30 bg-emerald-500/8'
                  }`}
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
                      Current Status
                    </p>
                    <p className="mt-0.5 text-[14px] font-bold text-foreground">
                      {settings.maintenanceMode ? 'Maintenance Mode Enabled' : 'Off · Website Live'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                      settings.maintenanceMode
                        ? 'border-amber-400/45 bg-amber-500/15 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
                        : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                    }`}
                  >
                    {settings.maintenanceMode ? 'Active' : 'Live'}
                  </span>
                </div>

                <ReadOnlyField label="Maintenance Headline" value={settings.maintenanceHeading} />
                <ReadOnlyField label="Maintenance Message" value={settings.maintenanceMessage} />
              </div>
            }
          >
            <form onSubmit={handleSave} className="space-y-5">
              <div
                className={`flex items-center justify-between gap-4 rounded-[12px] border p-4 transition-colors ${
                  settings.maintenanceMode
                    ? 'border-amber-400/45 bg-amber-500/10'
                    : 'border-line bg-canvas/60'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-[15px] font-bold text-foreground">
                      Toggle Public Maintenance Screen
                    </p>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        settings.maintenanceMode
                          ? 'border-amber-400/45 bg-amber-500/15 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
                          : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                      }`}
                    >
                      {settings.maintenanceMode ? 'Active' : 'Off · Site Live'}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-secondary">
                    Toggle auto-saves instantly. Public visitors see the maintenance notice while <code>/admin</code> stays accessible to you.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(settings.maintenanceMode)}
                  aria-label="Toggle public maintenance mode"
                  disabled={saving}
                  onClick={handleToggleMaintenance}
                  className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-colors disabled:opacity-55 ${
                    settings.maintenanceMode ? 'border-amber-400 bg-amber-400' : 'border-line-strong bg-surface'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full transition-transform ${
                      settings.maintenanceMode ? 'translate-x-6.5 bg-navy' : 'translate-x-1 bg-secondary'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label htmlFor="maint-heading" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Maintenance Headline
                </label>
                <input
                  id="maint-heading"
                  type="text"
                  value={settings.maintenanceHeading || ''}
                  onChange={(e) => setSettings((s) => ({ ...s, maintenanceHeading: e.target.value }))}
                  className={adminInputCls}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="maint-msg" className="text-[12.5px] font-medium text-foreground">
                    Maintenance Message
                  </label>
                  <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(settings.maintenanceMessage), WORD_LIMITS.maintenanceMsg)}`}>
                    {countWords(settings.maintenanceMessage)} / {WORD_LIMITS.maintenanceMsg} words
                  </span>
                </div>
                <textarea
                  id="maint-msg"
                  rows={4}
                  value={settings.maintenanceMessage || ''}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      maintenanceMessage: limitWords(e.target.value, WORD_LIMITS.maintenanceMsg),
                    }))
                  }
                  className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] leading-relaxed text-foreground outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end border-t border-line pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {saving ? 'Saving...' : 'Save Message Copy'}
                </button>
              </div>
            </form>
          </ReadOnlySection>

          {/* Live Visitor Preview */}
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface lg:col-span-5">
            <div className="flex items-center justify-between border-b border-line bg-canvas/55 px-4 py-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
                Visitor Screen Preview
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-400/70" />
                <span className="h-2 w-2 rounded-full bg-amber-400/70" />
                <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
              </span>
            </div>

            <div className="flex min-h-[300px] items-center justify-center bg-[#080F1C] p-6 text-center">
              <div className="w-full max-w-xs space-y-4 rounded-[14px] border border-white/10 bg-[#101B2E] p-5 shadow-xl">
                <img
                  src={settings.logo || '/sa-logo.png'}
                  alt=""
                  aria-hidden="true"
                  className="mx-auto h-9 w-9 object-contain"
                />
                <div className="space-y-1.5">
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#22D3EE]">
                    Scheduled Maintenance
                  </p>
                  <p className="font-display text-[17px] font-extrabold leading-snug text-white">
                    {settings.maintenanceHeading || 'We are upgrading our website.'}
                  </p>
                  <p className="text-[12px] leading-relaxed text-[#98A2B3]">
                    {settings.maintenanceMessage || 'We will be back shortly.'}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <span className="rounded-[7px] bg-[#22D3EE] px-3 py-1.5 text-[11px] font-semibold text-[#080F1C]">
                    WhatsApp Us ↗
                  </span>
                  <span className="truncate rounded-[7px] border border-white/15 px-2.5 py-1.5 text-[11px] text-white/90">
                    {settings.email || 'syedahmaddigital@gmail.com'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: LEGAL PAGES MANAGEMENT */}
      {activeTab === 'legal' && (
        <ReadOnlySection
          permission={PERMISSIONS.SETTINGS_WRITE}
          title="Legal Policies"
          description="Privacy Policy, Terms & Conditions, and Cookie Policy published on the website."
          headerRight={
            <a
              href={LEGAL_PAGES.find((l) => l.key === activeLegalKey)?.path || '/privacy-policy'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-[8px] border border-line-strong px-3 py-1.5 text-[12px] font-semibold text-accent-text hover:border-brand"
            >
              Open Live Page ↗
            </a>
          }
          readOnly={
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex flex-wrap gap-2">
                  {LEGAL_PAGES.map((lp) => {
                    const doc = legal[lp.key]
                    const active = activeLegalKey === lp.key
                    return (
                      <button
                        key={lp.key}
                        type="button"
                        onClick={() => setActiveLegalKey(lp.key)}
                        className={`inline-flex min-h-[36px] items-center gap-2 rounded-[8px] px-3 text-[12.5px] font-semibold transition-colors ${
                          active
                            ? 'bg-brand text-navy'
                            : 'border border-line bg-canvas text-secondary hover:text-foreground'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            doc?.published && doc?.content?.trim()
                              ? active
                                ? 'bg-navy'
                                : 'bg-emerald-400'
                              : active
                                ? 'bg-navy/50'
                                : 'bg-secondary/60'
                          }`}
                        />
                        <span>{lp.label}</span>
                      </button>
                    )
                  })}
                </div>
                <a
                  href={LEGAL_PAGES.find((l) => l.key === activeLegalKey)?.path || '/privacy-policy'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[8px] border border-line-strong px-3 py-1.5 text-[12px] font-semibold text-accent-text hover:border-brand"
                >
                  Open Live Page ↗
                </a>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <ReadOnlyField label="Page Title" value={currentLegal.title} />
                <ReadOnlyField label="Last Updated Date" value={currentLegal.lastUpdated} emptyText="Not confirmed" />
                <ReadOnlyField
                  label="Publication Mode"
                  value={currentLegal.published && currentLegal.content?.trim() ? 'Custom Policy Published' : 'Built-in Default Draft'}
                />
              </div>

              {currentLegal.subtitle && (
                <ReadOnlyField label="Intro Subtitle" value={currentLegal.subtitle} />
              )}

              <div className="rounded-[10px] border border-line bg-canvas/55 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
                  Policy Content Status
                </p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-foreground">
                  {currentLegal.content?.trim()
                    ? currentLegal.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 380) +
                      (currentLegal.content.replace(/<[^>]+>/g, ' ').trim().length > 380 ? '…' : '')
                    : 'Using the built-in legal page template. Use "Open Live Page" above to read the complete policy.'}
                </p>
              </div>
            </div>
          }
        >
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div className="flex flex-wrap gap-2">
                {LEGAL_PAGES.map((lp) => {
                  const doc = legal[lp.key]
                  const active = activeLegalKey === lp.key
                  return (
                    <button
                      key={lp.key}
                      type="button"
                      onClick={() => setActiveLegalKey(lp.key)}
                      className={`inline-flex min-h-[36px] items-center gap-2 rounded-[8px] px-3 text-[12.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-brand text-navy'
                          : 'border border-line bg-canvas text-secondary hover:text-foreground'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          doc?.published && doc?.content?.trim()
                            ? active
                              ? 'bg-navy'
                              : 'bg-emerald-400'
                            : active
                              ? 'bg-navy/50'
                              : 'bg-secondary/60'
                        }`}
                      />
                      <span>{lp.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="legal-title" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Page Title
                </label>
                <input
                  id="legal-title"
                  type="text"
                  value={currentLegal.title || ''}
                  onChange={(e) => updateCurrentLegal({ title: e.target.value })}
                  className={adminInputCls}
                />
              </div>

              <div>
                <label htmlFor="legal-updated" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Last Updated Date
                </label>
                <input
                  id="legal-updated"
                  type="text"
                  value={currentLegal.lastUpdated || ''}
                  onChange={(e) => updateCurrentLegal({ lastUpdated: e.target.value })}
                  placeholder="e.g. January 2027"
                  className={adminInputCls}
                />
              </div>

              <div className="flex items-end">
                <label className="flex h-[44px] w-full cursor-pointer items-center justify-between rounded-[10px] border border-line-strong bg-canvas px-3.5 text-[13px] font-medium text-foreground">
                  <span>Publish Custom Policy</span>
                  <input
                    type="checkbox"
                    checked={Boolean(currentLegal.published)}
                    onChange={(e) => updateCurrentLegal({ published: e.target.checked })}
                    className="h-4 w-4 accent-[#22D3EE]"
                  />
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="legal-subtitle" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                Intro Subtitle
              </label>
              <input
                id="legal-subtitle"
                type="text"
                value={currentLegal.subtitle || ''}
                onChange={(e) => updateCurrentLegal({ subtitle: e.target.value })}
                placeholder="Short description shown under the page heading..."
                className={adminInputCls}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                Legal Policy Content (Leave empty to keep built-in default template)
              </label>
              <RichTextEditor
                value={currentLegal.content || ''}
                onChange={(html) => updateCurrentLegal({ content: html })}
                placeholder="Write or paste your finalized legal policy text here..."
              />
            </div>

            <div className="flex justify-end border-t border-line pt-4">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {saving ? 'Saving...' : 'Save Legal Pages'}
              </button>
            </div>
          </form>
        </ReadOnlySection>
      )}
    </div>
  )
}
