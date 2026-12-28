import { useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Breadcrumbs from './ui/Breadcrumbs.jsx'
import { brand } from '../data.js'
import { MEETING_BOOKING_URL, hasRemoteContactApi, sendMessage } from '../api.js'

const SERVICES_REQUIRED = [
  'Website & Software Development',
  'E-Commerce Development',
  'AI & Business Automation',
  'UI/UX & Graphic Design',
  'SEO & Digital Marketing',
  'Maintenance & Technical Support',
]

const LEGACY_SERVICE_MAP = {
  'Website Development': 'Website & Software Development',
  'Web Development': 'Website & Software Development',
  'Full Stack Development': 'Website & Software Development',
  'Custom Software Development': 'Website & Software Development',
  'Custom Software': 'Website & Software Development',
  'Website & Software Development': 'Website & Software Development',
  'E-Commerce': 'E-Commerce Development',
  'E-Commerce Development': 'E-Commerce Development',
  'AI & Automation': 'AI & Business Automation',
  'AI Automation': 'AI & Business Automation',
  'AI Consultation': 'AI & Business Automation',
  'AI Chatbots': 'AI & Business Automation',
  'n8n Automation': 'AI & Business Automation',
  'Graphic Design': 'UI/UX & Graphic Design',
  'Graphic Design & Branding': 'UI/UX & Graphic Design',
  'UI/UX Design': 'UI/UX & Graphic Design',
  'Digital Marketing & SEO': 'SEO & Digital Marketing',
  'SEO & Marketing': 'SEO & Digital Marketing',
  'Local SEO': 'SEO & Digital Marketing',
  'Technical SEO': 'SEO & Digital Marketing',
  'Digital Marketing': 'SEO & Digital Marketing',
  'Social Media Management': 'SEO & Digital Marketing',
  'Website Care & Support': 'Maintenance & Technical Support',
  'Website Maintenance': 'Maintenance & Technical Support',
  'Business Digital Support': 'AI & Business Automation',
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const baseInputClass =
  'h-[46px] w-full rounded-[10px] border bg-canvas px-3.5 text-[16px] text-foreground outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-secondary/70 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)] sm:h-[48px] sm:px-4 lg:text-[15px]'

function fieldBorder(hasError) {
  return hasError
    ? 'border-rose-400/90 hover:border-rose-400'
    : 'border-line-strong hover:border-foreground/35'
}

function DiagonalArrow({ className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}

function ChevronIcon({ open = false, className = 'h-4 w-4' }) {
  return (
    <svg
      className={`${className} transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  )
}

function normalizeService(value) {
  if (!value) return ''
  const trimmed = String(value).trim()
  if (SERVICES_REQUIRED.includes(trimmed)) return trimmed
  if (LEGACY_SERVICE_MAP[trimmed]) return LEGACY_SERVICE_MAP[trimmed]
  const lower = trimmed.toLowerCase()
  if (lower.includes('ai') || lower.includes('automation') || lower.includes('chatbot') || lower.includes('n8n')) {
    return 'AI & Business Automation'
  }
  if (lower.includes('e-commerce') || lower.includes('ecommerce') || lower.includes('shopify') || lower.includes('store')) {
    return 'E-Commerce Development'
  }
  if (lower.includes('design') || lower.includes('ui') || lower.includes('brand') || lower.includes('logo')) {
    return 'UI/UX & Graphic Design'
  }
  if (lower.includes('seo') || lower.includes('marketing') || lower.includes('social')) {
    return 'SEO & Digital Marketing'
  }
  if (lower.includes('maintenance') || lower.includes('support') || lower.includes('hosting')) {
    return 'Maintenance & Technical Support'
  }
  if (lower.includes('web') || lower.includes('software') || lower.includes('mern') || lower.includes('react')) {
    return 'Website & Software Development'
  }
  return ''
}

function parseQueryPreset(search) {
  if (!search) return null
  const params = new URLSearchParams(search)
  const service = params.get('service') || ''
  const industry = params.get('industry') || ''
  const project = params.get('project') || ''
  const topic = (params.get('topic') || params.get('type') || '').toLowerCase()
  const aiConsultation = topic === 'ai' || topic === 'ai-consultation' || params.get('ai') === '1'
  if (!service && !industry && !project && !aiConsultation) return null
  return {
    service: aiConsultation && !service ? 'AI & Business Automation' : service,
    industry,
    project,
    aiConsultation,
  }
}

function buildDirectLinks({ name, email, phone, company, budget, service, industry, project, message }) {
  const lines = [
    `Hello ${brand.name},`,
    name.trim() ? `Name: ${name.trim()}` : null,
    email.trim() ? `Email: ${email.trim()}` : null,
    `Service Required: ${service || 'General Inquiry'}`,
    industry ? `Industry: ${industry}` : null,
    project ? `Reference Project: ${project}` : null,
    phone.trim() ? `Phone / WhatsApp: ${phone.trim()}` : null,
    company.trim() ? `Company: ${company.trim()}` : null,
    budget.trim() ? `Estimated Budget: ${budget.trim()}` : null,
    message.trim() ? `Project Details: ${message.trim()}` : null,
  ].filter(Boolean)

  const body = lines.join('\n')
  const subject = `Project Inquiry: ${service || 'New Project'}`

  return {
    whatsappUrl: `${brand.whatsappHref}?text=${encodeURIComponent(body)}`,
    mailtoUrl: `mailto:${brand.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    plainText: body,
  }
}

export default function Contact({
  inquiryPreset: propPreset = null,
  embedded = true,
  sectionId = 'contact',
  eyebrow = 'Contact',
  heading = "Let's build something meaningful.",
  description = 'Share your project goals below or reach out directly for a clear scope and next step.',
}) {
  const location = useLocation()
  const queryPreset = parseQueryPreset(location.search)
  const inquiryPreset = propPreset || location.state?.inquiryPreset || queryPreset || null

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    budget: '',
    message: '',
    website: '',
  })
  const [service, setService] = useState('')
  const [contextMeta, setContextMeta] = useState({ industry: '', project: '', aiConsultation: false })
  const [showAdditional, setShowAdditional] = useState(false)
  const [errors, setErrors] = useState({})
  const [lastPresetKey, setLastPresetKey] = useState(null)
  const [status, setStatus] = useState({ s: 'idle', msg: '', links: null })

  // Duplicate submission guards (prevents rapid double clicks & identical re-submits)
  const submittingRef = useRef(false)
  const lastSubmittedHashRef = useRef('')

  const presetIndustry = inquiryPreset?.industry || inquiryPreset?.businessType || ''
  const presetProject = inquiryPreset?.project || ''
  const presetAi = Boolean(
    inquiryPreset?.aiConsultation ||
      String(inquiryPreset?.service || '').toLowerCase().includes('ai'),
  )

  const presetKey = inquiryPreset
    ? `${inquiryPreset._ts || ''}|${inquiryPreset.service || ''}|${presetIndustry}|${presetProject}|${presetAi}|${inquiryPreset.message || ''}`
    : null

  // Carry over selected service, industry, project or AI consultation seamlessly into the form
  if (presetKey && presetKey !== lastPresetKey) {
    setLastPresetKey(presetKey)
    const normalized = normalizeService(
      presetAi && !inquiryPreset.service ? 'AI & Business Automation' : inquiryPreset.service,
    )
    if (normalized) {
      setService(normalized)
    }
    setContextMeta({
      industry: presetIndustry,
      project: presetProject,
      aiConsultation: presetAi,
    })

    const presetParts = [
      presetIndustry && !inquiryPreset.message?.includes(presetIndustry)
        ? `Industry: ${presetIndustry}`
        : null,
      presetProject && !inquiryPreset.message?.includes(presetProject)
        ? `Similar to project: ${presetProject}`
        : null,
      presetAi && !inquiryPreset.message
        ? 'Looking for an AI & workflow automation consultation.'
        : null,
      inquiryPreset.message || null,
    ].filter(Boolean)

    if (presetParts.length > 0) {
      setForm((f) => ({ ...f, message: presetParts.join('. ') }))
    }
    if (status.s === 'ok' || status.s === 'error') {
      setStatus({ s: 'idle', msg: '', links: null })
    }
    setErrors({})
  }

  const setField = (k) => (e) => {
    const val = e.target.value
    setForm((f) => ({ ...f, [k]: val }))
    if (errors[k]) {
      setErrors((prev) => ({ ...prev, [k]: '' }))
    }
    if (status.s === 'error' || status.s === 'duplicate') {
      setStatus({ s: 'idle', msg: '', links: null })
    }
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Please enter your full name.'
    }
    if (!form.email.trim() || !EMAIL_RE.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.'
    }
    if (!service) {
      next.service = 'Please select the service you need.'
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      next.message = 'Please share a brief note about your project (at least 10 characters).'
    }
    return next
  }

  const resetForm = () => {
    setForm({ name: '', email: '', phone: '', company: '', budget: '', message: '', website: '' })
    setService('')
    setShowAdditional(false)
    setErrors({})
    setStatus({ s: 'idle', msg: '', links: null })
  }

  const submit = async (e) => {
    e.preventDefault()

    // Synchronous duplicate click lock
    if (submittingRef.current || status.s === 'busy') return

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      const firstKey = Object.keys(validationErrors)[0]
      const targetId =
        firstKey === 'service' ? `${sectionId}-service` : `${sectionId}-${firstKey}`
      document.getElementById(targetId)?.focus()
      return
    }

    const payloadHash = [
      form.name.trim().toLowerCase(),
      form.email.trim().toLowerCase(),
      service,
      form.message.trim().toLowerCase(),
    ].join('|')

    if (lastSubmittedHashRef.current && lastSubmittedHashRef.current === payloadHash) {
      const links = buildDirectLinks({ ...form, service, ...contextMeta })
      setStatus({
        s: 'duplicate',
        msg: 'This exact inquiry was already prepared. You can send it directly via WhatsApp or Email below, or update your message to send a new inquiry.',
        links,
      })
      return
    }

    const links = buildDirectLinks({ ...form, service, ...contextMeta })

    // If no remote contact API is configured, never silently discard: keep brief & present direct send actions
    if (!hasRemoteContactApi) {
      lastSubmittedHashRef.current = payloadHash
      setStatus({
        s: 'ready',
        msg: 'Your project brief is formatted and ready. Choose WhatsApp or Email below to send it directly to Syed Ahmad Digital.',
        links,
      })
      return
    }

    submittingRef.current = true
    setStatus({ s: 'busy', msg: '', links: null })

    const metaParts = [
      `Service: ${service}`,
      contextMeta.industry ? `Industry: ${contextMeta.industry}` : null,
      contextMeta.project ? `Project Ref: ${contextMeta.project}` : null,
      form.phone.trim() ? `Phone: ${form.phone.trim()}` : null,
      form.company.trim() ? `Company: ${form.company.trim()}` : null,
      form.budget.trim() ? `Budget: ${form.budget.trim()}` : null,
    ].filter(Boolean)

    const composedMessage = `[${metaParts.join(' | ')}]\n${form.message.trim()}`.slice(0, 2000)

    try {
      await sendMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        company: form.company.trim(),
        businessName: form.company.trim(),
        budget: form.budget.trim(),
        service,
        industry: contextMeta.industry,
        businessType: contextMeta.industry,
        project: contextMeta.project,
        message: composedMessage,
        website: form.website,
      })
      lastSubmittedHashRef.current = payloadHash
      setStatus({
        s: 'ok',
        msg: 'Thank you. Your inquiry has been received and we will respond directly with next steps.',
        links,
      })
      setForm({ name: '', email: '', phone: '', company: '', budget: '', message: '', website: '' })
      setService('')
      setShowAdditional(false)
      setErrors({})
    } catch (err) {
      // Never silently discard the user's inquiry: preserve all form inputs and offer retry + direct channels
      setStatus({
        s: 'error',
        msg:
          err?.message ||
          'We could not submit the form right now. Your message is still saved below, so you can retry or send it immediately on WhatsApp or Email.',
        links,
      })
    } finally {
      submittingRef.current = false
    }
  }

  const contextTags = [
    contextMeta.aiConsultation ? 'AI & Automation Consultation' : null,
    contextMeta.industry ? `Industry: ${contextMeta.industry}` : null,
    contextMeta.project ? `Reference: ${contextMeta.project}` : null,
  ].filter(Boolean)

  return (
    <section
      id={sectionId}
      aria-labelledby={`${sectionId}-heading`}
      className={`relative ${
        embedded
          ? "cv-auto border-t border-line bg-[#0C1526] px-4 py-12 sm:px-6 sm:py-20 md:py-24 lg:px-8 lg:py-28 [html[data-theme='light']_&]:bg-offwhite"
          : 'bg-canvas px-4 pt-[74px] pb-10 sm:px-6 sm:pt-[94px] sm:pb-16 md:pt-[108px] md:pb-20 lg:px-8'
      }`}
    >
      <div className="mx-auto w-full max-w-7xl">
        {!embedded && (
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Contact' },
            ]}
          />
        )}

        <div className="grid grid-cols-1 items-start gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-14">
          {/* LEFT: Single Clear Heading + Actionable Direct Contact Channels */}
          <div className="flex flex-col justify-between space-y-4 sm:space-y-5 lg:col-span-5 lg:space-y-8">
            <div className="space-y-2 sm:space-y-3">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-accent-text sm:text-[12.5px]">
                {eyebrow}
              </p>

              {embedded ? (
                <h2
                  id={`${sectionId}-heading`}
                  className="font-display text-[clamp(1.625rem,3.6vw,3.15rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground [text-wrap:balance]"
                >
                  {heading}
                </h2>
              ) : (
                <h1
                  id={`${sectionId}-heading`}
                  className="font-display text-[clamp(1.95rem,3.8vw,3.25rem)] font-extrabold leading-[1.08] tracking-[-0.032em] text-foreground [text-wrap:balance]"
                >
                  {heading}
                </h1>
              )}

              <p className="max-w-md text-[15px] leading-[1.6] text-secondary sm:text-[16px] sm:leading-[1.65]">
                {description}
              </p>
            </div>

            {/* Compact Side-by-Side Direct Actions on Mobile (< lg) */}
            <div className="grid grid-cols-2 gap-2.5 lg:hidden">
              <a
                href={brand.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-3.5 text-[14px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
              >
                <span>WhatsApp</span>
                <DiagonalArrow className="h-3.5 w-3.5 shrink-0" />
              </a>

              <a
                href={`mailto:${brand.email}`}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-3.5 text-[14px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
              >
                <span>Email Us</span>
                <DiagonalArrow className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>

            {/* Optional Meeting Booking Link (Rendered ONLY when configured via VITE_BOOKING_URL) */}
            {MEETING_BOOKING_URL && (
              <div className="lg:hidden">
                <a
                  href={MEETING_BOOKING_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-brand/50 bg-brand/10 px-4 text-[14px] font-semibold text-accent-text transition-colors hover:bg-brand/15"
                >
                  <span>Schedule a Discovery Call</span>
                  <DiagonalArrow className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            )}

            {/* Desktop Direct Contact Editorial Rows */}
            <div className="hidden divide-y divide-line border-y border-line lg:block">
              <a
                href={brand.whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between gap-4 py-4.5 transition-colors"
              >
                <div>
                  <span className="block font-display text-[17px] font-bold text-foreground transition-colors group-hover:text-accent-text">
                    WhatsApp
                  </span>
                  <span className="mt-0.5 block text-[13.5px] text-secondary">
                    {brand.whatsappNumber} · Fastest direct conversation
                  </span>
                </div>
                <DiagonalArrow className="h-4 w-4 shrink-0 text-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text" />
              </a>

              <a
                href={`mailto:${brand.email}`}
                className="group flex items-center justify-between gap-4 py-4.5 transition-colors"
              >
                <div className="min-w-0">
                  <span className="block font-display text-[17px] font-bold text-foreground transition-colors group-hover:text-accent-text">
                    Business Email
                  </span>
                  <span className="mt-0.5 block truncate text-[13.5px] text-secondary">
                    {brand.email}
                  </span>
                </div>
                <DiagonalArrow className="h-4 w-4 shrink-0 text-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text" />
              </a>

              {MEETING_BOOKING_URL && (
                <a
                  href={MEETING_BOOKING_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-4 py-4.5 transition-colors"
                >
                  <div>
                    <span className="block font-display text-[17px] font-bold text-accent-text transition-colors group-hover:text-foreground">
                      Schedule a Consultation
                    </span>
                    <span className="mt-0.5 block text-[13.5px] text-secondary">
                      Book an online discovery call
                    </span>
                  </div>
                  <DiagonalArrow className="h-4 w-4 shrink-0 text-accent-text transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              )}
            </div>

            {/* Location & Working Hours (Desktop left column; rendered below form on mobile) */}
            <div className="hidden space-y-1.5 text-[13.5px] text-secondary lg:block">
              <p>
                <span className="font-medium text-foreground">Working Hours:</span> {brand.workingHours}
              </p>
              <p>
                <span className="font-medium text-foreground">Location:</span> {brand.location}
              </p>
            </div>
          </div>

          {/* RIGHT: Reusable Consultation Form */}
          <div className="rounded-[14px] border border-line bg-surface p-4 sm:rounded-[16px] sm:p-7 lg:col-span-7 lg:p-9">
            {status.s === 'ok' || status.s === 'ready' ? (
              <div role="status" aria-live="polite" className="py-6 text-center sm:py-8">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-text">
                  {status.s === 'ok' ? 'Inquiry Received' : 'Brief Ready to Send'}
                </p>
                <h3 className="mt-2 font-display text-xl font-bold text-foreground sm:text-2xl">
                  {status.s === 'ok' ? 'Thank you for reaching out.' : 'Send your prepared project brief.'}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-secondary">
                  {status.msg}
                </p>

                {status.links && (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                    <a
                      href={status.links.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-brand px-4 text-sm font-semibold text-navy transition-colors hover:bg-[#47DEF2] sm:flex-none sm:px-5"
                    >
                      <span>Send on WhatsApp</span>
                      <DiagonalArrow className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={status.links.mailtoUrl}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-line-strong px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground sm:flex-none sm:px-5"
                    >
                      <span>Send via Email</span>
                      <DiagonalArrow className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}

                <div className="mt-5 flex items-center justify-center gap-5">
                  {status.s === 'ready' && (
                    <button
                      type="button"
                      onClick={() => setStatus({ s: 'idle', msg: '', links: null })}
                      className="min-h-[44px] px-2 text-sm font-medium text-accent-text underline-offset-4 transition-colors hover:underline"
                    >
                      Edit brief
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetForm}
                    className="min-h-[44px] px-2 text-sm font-medium text-secondary underline-offset-4 transition-colors hover:text-foreground hover:underline"
                  >
                    Start another brief
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="space-y-3.5 sm:space-y-4">
                {/* Prefilled Context Summary (when coming from a specific industry, project or AI CTA) */}
                {contextTags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line pb-3 text-[12.5px] text-secondary">
                    <span className="font-semibold uppercase tracking-[0.1em] text-accent-text">
                      Prefilled:
                    </span>
                    {contextTags.map((tag) => (
                      <span key={tag} className="text-foreground">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Accessible Error / Duplicate Notice (Preserves all entered fields) */}
                {(status.s === 'error' || status.s === 'duplicate') && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="space-y-3 rounded-[10px] border border-amber-400/40 bg-amber-500/10 p-3.5 text-[13.5px] leading-relaxed text-foreground"
                  >
                    <p>{status.msg}</p>
                    {status.links && (
                      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[13px] font-semibold">
                        <a
                          href={status.links.whatsappUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-accent-text hover:underline"
                        >
                          <span>Send on WhatsApp</span>
                          <DiagonalArrow className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href={status.links.mailtoUrl}
                          className="inline-flex items-center gap-1 text-foreground hover:underline"
                        >
                          <span>Send via Email</span>
                          <DiagonalArrow className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Honeypot anti-spam */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor={`${sectionId}-website`}>Website</label>
                  <input
                    id={`${sectionId}-website`}
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={setField('website')}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                  <div>
                    <label
                      htmlFor={`${sectionId}-name`}
                      className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                    >
                      Full Name <span className="text-accent-text">*</span>
                    </label>
                    <input
                      id={`${sectionId}-name`}
                      type="text"
                      required
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? `${sectionId}-name-err` : undefined}
                      placeholder="Your name"
                      value={form.name}
                      onChange={setField('name')}
                      className={`${baseInputClass} ${fieldBorder(errors.name)}`}
                    />
                    {errors.name && (
                      <p id={`${sectionId}-name-err`} role="alert" className="mt-1 text-[12.5px] text-rose-400 [html[data-theme='light']_&]:text-rose-700">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${sectionId}-email`}
                      className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                    >
                      Email <span className="text-accent-text">*</span>
                    </label>
                    <input
                      id={`${sectionId}-email`}
                      type="email"
                      required
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? `${sectionId}-email-err` : undefined}
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={setField('email')}
                      className={`${baseInputClass} ${fieldBorder(errors.email)}`}
                    />
                    {errors.email && (
                      <p id={`${sectionId}-email-err`} role="alert" className="mt-1 text-[12.5px] text-rose-400 [html[data-theme='light']_&]:text-rose-700">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${sectionId}-service`}
                      className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                    >
                      Service Required <span className="text-accent-text">*</span>
                    </label>
                    <select
                      id={`${sectionId}-service`}
                      required
                      aria-invalid={Boolean(errors.service)}
                      aria-describedby={errors.service ? `${sectionId}-service-err` : undefined}
                      value={service}
                      onChange={(e) => {
                        setService(e.target.value)
                        if (errors.service) setErrors((prev) => ({ ...prev, service: '' }))
                      }}
                      className={`${baseInputClass} ${fieldBorder(errors.service)}`}
                    >
                      <option value="" disabled>
                        Select a service...
                      </option>
                      {SERVICES_REQUIRED.map((label) => (
                        <option key={label} value={label}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {errors.service && (
                      <p id={`${sectionId}-service-err`} role="alert" className="mt-1 text-[12.5px] text-rose-400 [html[data-theme='light']_&]:text-rose-700">
                        {errors.service}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`${sectionId}-phone`}
                      className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                    >
                      Phone / WhatsApp <span className="font-normal text-secondary">(Optional)</span>
                    </label>
                    <input
                      id={`${sectionId}-phone`}
                      type="tel"
                      autoComplete="tel"
                      placeholder="Your phone or WhatsApp"
                      value={form.phone}
                      onChange={setField('phone')}
                      className={`${baseInputClass} ${fieldBorder(false)}`}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`${sectionId}-message`}
                      className="text-[13.5px] font-medium text-foreground"
                    >
                      Project Details <span className="text-accent-text">*</span>
                    </label>
                    <span className="text-xs tabular-nums text-secondary">
                      {form.message.length}/1600
                    </span>
                  </div>
                  <textarea
                    id={`${sectionId}-message`}
                    rows={4}
                    required
                    maxLength={1600}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? `${sectionId}-message-err` : undefined}
                    placeholder="Briefly describe your goals, timeline or what you need built..."
                    value={form.message}
                    onChange={setField('message')}
                    className={`h-[108px] w-full resize-y rounded-[10px] border bg-canvas px-3.5 py-2.5 text-[16px] leading-[1.5] text-foreground outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-secondary/70 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)] sm:h-[118px] sm:px-4 sm:py-3 lg:text-[15px] ${fieldBorder(errors.message)}`}
                  />
                  {errors.message && (
                    <p id={`${sectionId}-message-err`} role="alert" className="mt-1 text-[12.5px] text-rose-400 [html[data-theme='light']_&]:text-rose-700">
                      {errors.message}
                    </p>
                  )}
                </div>

                {/* Accessible Expandable Optional Details (Company Name & Estimated Budget) */}
                <div className="border-t border-line pt-2.5">
                  <button
                    type="button"
                    aria-expanded={showAdditional}
                    aria-controls={`${sectionId}-additional-details`}
                    onClick={() => setShowAdditional((prev) => !prev)}
                    className="inline-flex min-h-[44px] items-center gap-2 text-[13.5px] font-medium text-secondary transition-colors hover:text-foreground"
                  >
                    <span>Additional Details (Company &amp; Budget)</span>
                    <ChevronIcon open={showAdditional} className="h-3.5 w-3.5" />
                  </button>

                  {showAdditional && (
                    <div
                      id={`${sectionId}-additional-details`}
                      className="hero-fade mt-2 grid grid-cols-1 gap-3.5 pb-1 sm:grid-cols-2 sm:gap-4"
                    >
                      <div>
                        <label
                          htmlFor={`${sectionId}-company`}
                          className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                        >
                          Company Name <span className="font-normal text-secondary">(Optional)</span>
                        </label>
                        <input
                          id={`${sectionId}-company`}
                          type="text"
                          autoComplete="organization"
                          placeholder="Your business or brand"
                          value={form.company}
                          onChange={setField('company')}
                          className={`${baseInputClass} ${fieldBorder(false)}`}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${sectionId}-budget`}
                          className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                        >
                          Estimated Budget <span className="font-normal text-secondary">(Optional)</span>
                        </label>
                        <input
                          id={`${sectionId}-budget`}
                          type="text"
                          placeholder="Flexible or target range"
                          value={form.budget}
                          onChange={setField('budget')}
                          className={`${baseInputClass} ${fieldBorder(false)}`}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={status.s === 'busy'}
                    aria-busy={status.s === 'busy'}
                    className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-6 py-2.5 text-[14.5px] font-semibold text-navy transition-colors duration-200 hover:bg-[#47DEF2] disabled:cursor-not-allowed disabled:opacity-55 sm:w-auto"
                  >
                    <span>{status.s === 'busy' ? 'Sending Inquiry...' : 'Send Inquiry'}</span>
                    <DiagonalArrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>

                  {embedded && (
                    <p className="text-[12.5px] text-secondary lg:hidden">
                      {brand.workingHours}
                    </p>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Mobile Working Hours & Location positioned cleanly below the consultation form (< lg) */}
          {!embedded && (
            <div className="space-y-1.5 border-t border-line pt-4 text-[13.5px] text-secondary lg:hidden">
              <p>
                <span className="font-medium text-foreground">Working Hours:</span> {brand.workingHours}
              </p>
              <p>
                <span className="font-medium text-foreground">Location:</span> {brand.location}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
