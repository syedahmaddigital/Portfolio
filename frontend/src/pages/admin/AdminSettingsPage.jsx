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

const SOCIAL_FIELDS = [
  { key: 'linkedin', label: 'LinkedIn URL', placeholder: 'https://www.linkedin.com/in/...' },
  { key: 'github', label: 'GitHub URL', placeholder: 'https://github.com/...' },
  { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
  { key: 'facebook', label: 'Facebook URL', placeholder: 'https://facebook.com/...' },
  { key: 'twitter', label: 'X (Twitter) URL', placeholder: 'https://x.com/...' },
  { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/...' },
]

const LEGAL_PAGES = [
  { key: 'privacyPolicy', label: 'Privacy Policy', path: '/privacy-policy' },
  { key: 'termsAndConditions', label: 'Terms & Conditions', path: '/terms-and-conditions' },
  { key: 'cookiePolicy', label: 'Cookie Policy', path: '/cookie-policy' },
]

export default function AdminSettingsPage() {
  const { token, refreshData, notify } = useOutletContext()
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
    if (!token || !settings || saving) return
    const nextValue = !settings.maintenanceMode
    const nextSettings = { ...settings, maintenanceMode: nextValue }
    setSettings(nextSettings)
    setSaving(true)
    try {
      const res = await adminSiteConfigApi.update(token, { settings: nextSettings })
      setSettings(res.config.settings)
      broadcastSiteSync('sa-site-config-sync')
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
    if (!token || !settings || saving) return
    setSaving(true)
    try {
      const payload = activeTab === 'legal' ? { legal } : { settings }
      const res = await adminSiteConfigApi.update(token, payload)
      setSettings(res.config.settings)
      setLegal(res.config.legal)
      broadcastSiteSync('sa-site-config-sync')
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
      notify('ok', field === 'logo' ? 'Logo uploaded. Click Save Settings to apply.' : 'Favicon uploaded. Click Save Settings to apply.')
    } catch (err) {
      notify('error', err.message || 'Upload failed.')
    } finally {
      setUploadingField('')
    }
  }

  if (loading || !settings || !legal) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-[14px] border border-line bg-surface" />
        <div className="h-72 animate-pulse rounded-[14px] border border-line bg-surface" />
      </div>
    )
  }

  const TABS = [
    { id: 'brand', label: 'Brand & Contact' },
    { id: 'socials', label: 'Social Links' },
    { id: 'maintenance', label: settings.maintenanceMode ? 'Maintenance (ACTIVE)' : 'Maintenance Mode' },
    { id: 'legal', label: 'Legal Pages' },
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-secondary">
          Configure agency branding, logo, favicon, contact details, social links, maintenance mode, and legal policies.
        </p>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex min-h-[40px] items-center justify-center rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {settings.maintenanceMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-amber-400/50 bg-amber-500/12 px-4 py-3 text-[13.5px] text-amber-200 [html[data-theme='light']_&]:text-amber-900">
          <span>
            <strong>Maintenance Mode is currently ON.</strong> Public visitors see the maintenance notice while <code>/admin</code> stays accessible to you.
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('maintenance')}
            className="rounded-[8px] border border-amber-400/50 px-3 py-1 text-[12px] font-semibold"
          >
            Manage
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-brand text-navy'
                : 'border border-line bg-surface text-secondary hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BRAND & CONTACT */}
      {activeTab === 'brand' && (
        <form onSubmit={handleSave} className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-agency-name" className="mb-1 block text-[13px] font-medium text-foreground">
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
              <label htmlFor="set-short-name" className="mb-1 block text-[13px] font-medium text-foreground">
                Navbar Short Brand Name
              </label>
              <input
                id="set-short-name"
                type="text"
                value={settings.shortName || ''}
                onChange={(e) => setSettings((s) => ({ ...s, shortName: e.target.value }))}
                className={adminInputCls}
              />
            </div>

            {/* Logo Upload */}
            <div>
              <span className="mb-1 block text-[13px] font-medium text-foreground">Agency Logo</span>
              <div className="flex items-center gap-3 rounded-[10px] border border-line-strong bg-canvas p-2.5">
                <img
                  src={settings.logo || '/sa-logo.png'}
                  alt="Agency logo"
                  className="h-11 w-11 shrink-0 rounded-[8px] border border-line bg-surface object-contain p-1"
                />
                <label className="inline-flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] bg-brand px-3.5 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2]">
                  <span>{uploadingField === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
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

            {/* Favicon Upload */}
            <div>
              <span className="mb-1 block text-[13px] font-medium text-foreground">Browser Favicon</span>
              <div className="flex items-center gap-3 rounded-[10px] border border-line-strong bg-canvas p-2.5">
                <img
                  src={settings.favicon || '/sa-logo.png'}
                  alt="Favicon"
                  className="h-11 w-11 shrink-0 rounded-[8px] border border-line bg-surface object-contain p-1.5"
                />
                <label className="inline-flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] border border-line-strong bg-surface px-3.5 text-[12.5px] font-semibold text-foreground hover:border-brand">
                  <span>{uploadingField === 'favicon' ? 'Uploading...' : 'Upload Favicon'}</span>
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

            <div>
              <label htmlFor="set-whatsapp" className="mb-1 block text-[13px] font-medium text-foreground">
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
              <label htmlFor="set-email" className="mb-1 block text-[13px] font-medium text-foreground">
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
              <label htmlFor="set-address" className="mb-1 block text-[13px] font-medium text-foreground">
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
              <label htmlFor="set-hours" className="mb-1 block text-[13px] font-medium text-foreground">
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

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save Brand & Contact Settings'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: SOCIAL MEDIA LINKS */}
      {activeTab === 'socials' && (
        <form onSubmit={handleSave} className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div>
            <h2 className="font-display text-[17px] font-bold text-foreground">Social Media Profiles</h2>
            <p className="mt-0.5 text-[13px] text-secondary">
              Leave any unused platform blank to hide it from the public footer.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {SOCIAL_FIELDS.map((item) => (
              <div key={item.key}>
                <label htmlFor={`social-${item.key}`} className="mb-1 block text-[13px] font-medium text-foreground">
                  {item.label}
                </label>
                <input
                  id={`social-${item.key}`}
                  type="url"
                  value={settings.socials?.[item.key] || ''}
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
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save Social Links'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: MAINTENANCE MODE */}
      {activeTab === 'maintenance' && (
        <form onSubmit={handleSave} className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-line bg-canvas/60 p-4">
            <div>
              <h2 className="font-display text-[16.5px] font-bold text-foreground">
                Public Maintenance Mode
              </h2>
              <p className="mt-0.5 text-[13px] text-secondary">
                When enabled, visitors see a branded maintenance notice with your WhatsApp &amp; email. Your Admin Dashboard remains 100% accessible.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.maintenanceMode)}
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
            <label htmlFor="maint-heading" className="mb-1 block text-[13px] font-medium text-foreground">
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
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="maint-msg" className="text-[13px] font-medium text-foreground">
                Maintenance Message
              </label>
              <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(settings.maintenanceMessage), WORD_LIMITS.maintenanceMsg)}`}>
                {countWords(settings.maintenanceMessage)} / {WORD_LIMITS.maintenanceMsg} words
              </span>
            </div>
            <textarea
              id="maint-msg"
              rows={3}
              value={settings.maintenanceMessage || ''}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  maintenanceMessage: limitWords(e.target.value, WORD_LIMITS.maintenanceMsg),
                }))
              }
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save Maintenance Settings'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: LEGAL PAGES MANAGEMENT */}
      {activeTab === 'legal' && (
        <form onSubmit={handleSave} className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {LEGAL_PAGES.map((lp) => (
                <button
                  key={lp.key}
                  type="button"
                  onClick={() => setActiveLegalKey(lp.key)}
                  className={`min-h-[36px] rounded-[8px] px-3 text-[12.5px] font-semibold ${
                    activeLegalKey === lp.key
                      ? 'bg-brand text-navy'
                      : 'border border-line bg-canvas text-secondary hover:text-foreground'
                  }`}
                >
                  {lp.label}
                </button>
              ))}
            </div>
            <a
              href={LEGAL_PAGES.find((l) => l.key === activeLegalKey)?.path || '/privacy-policy'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12.5px] font-semibold text-accent-text hover:underline"
            >
              Open Live Page ↗
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="legal-title" className="mb-1 block text-[13px] font-medium text-foreground">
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
              <label htmlFor="legal-updated" className="mb-1 block text-[13px] font-medium text-foreground">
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
                <span>Publish Custom Content</span>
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
            <label htmlFor="legal-subtitle" className="mb-1 block text-[13px] font-medium text-foreground">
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
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Legal Policy Content (Leave empty to keep built-in default template)
            </label>
            <RichTextEditor
              value={currentLegal.content || ''}
              onChange={(html) => updateCurrentLegal({ content: html })}
              placeholder="Write or paste your finalized legal policy text here..."
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save Legal Pages'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
