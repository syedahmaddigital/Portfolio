import { useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  clearAdminSpamInquiries,
  deleteAdminInquiry,
  patchAdminInquiry,
} from '../../api.js'
import { brand } from '../../data.js'
import {
  WORD_LIMITS,
  adminInputCls,
  countWords,
  formatAdminDate,
  limitWords,
  statusBadgeClass,
  statusLabel,
  wordCountTone,
} from './adminUtils.js'
import { PERMISSIONS, usePermissions } from './permissions/index.js'
import { ConfirmDialog } from './projects/ProjectModals.jsx'

const PIPELINE_STEPS = [
  { id: 'new', label: 'New', dot: 'bg-amber-400' },
  { id: 'contacted', label: 'Contacted', dot: 'bg-sky-400' },
  { id: 'proposal_sent', label: 'Proposal', fullLabel: 'Proposal Sent', dot: 'bg-indigo-400' },
  { id: 'negotiation', label: 'Negotiation', dot: 'bg-orange-400' },
  { id: 'won', label: 'Won', dot: 'bg-emerald-400' },
]

const JOURNEY_STAGES = [
  ...PIPELINE_STEPS,
  { id: 'lost', label: 'Lost', dot: 'bg-rose-400' },
]

const FILTER_TABS = [
  { id: 'all', label: 'All Active' },
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'proposal_sent', label: 'Proposal Sent' },
  { id: 'negotiation', label: 'Negotiation' },
  { id: 'won', label: 'Won' },
  { id: 'lost', label: 'Lost' },
  { id: 'followup', label: 'Follow-ups' },
  { id: 'spam', label: 'Spam' },
]

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function normalizePhoneForWhatsApp(phone) {
  const digits = String(phone || '').replace(/[^0-9]/g, '')
  if (!digits) return ''
  if (digits.startsWith('03') && digits.length === 11) {
    return `92${digits.slice(1)}`
  }
  return digits
}

function toDatetimeLocalValue(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function buildPresetDatetime(daysAhead, hour = 11) {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  d.setHours(hour, 0, 0, 0)
  return toDatetimeLocalValue(d.toISOString())
}

function formatShortDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return '—'
  }
}

function isFollowUpDue(iso) {
  if (!iso) return false
  const t = new Date(iso).getTime()
  return !Number.isNaN(t) && t <= Date.now() + 24 * 60 * 60 * 1000
}

function isFollowUpOverdue(iso) {
  if (!iso) return false
  const t = new Date(iso).getTime()
  return !Number.isNaN(t) && t < Date.now()
}

function escapeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ')
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function exportInquiriesCsv(list) {
  const headers = [
    'Date',
    'Client Name',
    'Email',
    'WhatsApp',
    'Service',
    'Budget',
    'Company',
    'Industry',
    'Status',
    'Follow-Up Reminder',
    'Project Details',
    'Private Notes',
  ]

  const rows = list.map((item) => {
    const combinedNotes = [
      item.privateNotes,
      ...(item.notesHistory || []).map((n) => n.text),
    ]
      .filter(Boolean)
      .join(' | ')

    return [
      item.createdAt ? new Date(item.createdAt).toISOString() : '',
      item.name,
      item.email,
      item.phone,
      item.service,
      item.budget,
      item.company,
      item.industry,
      statusLabel(item.status),
      item.followUpAt ? new Date(item.followUpAt).toISOString() : '',
      item.message,
      combinedNotes,
    ]
      .map(escapeCsvCell)
      .join(',')
  })

  const csvContent = `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 10)
  link.href = url
  link.download = `syed-ahmad-inquiries-${stamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function StatusDot({ status }) {
  const stage = JOURNEY_STAGES.find((s) => s.id === status)
  const dotCls = stage
    ? stage.dot
    : status === 'spam'
      ? 'bg-rose-400'
      : 'bg-secondary'
  return <span className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${dotCls}`} aria-hidden="true" />
}

function MailIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}

function PhoneIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  )
}

function ClockIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function ChatIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  )
}

function CopyIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function CheckIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5L20 7" />
    </svg>
  )
}

function InquiryDetailPanel({
  inquiry,
  token,
  canDelete,
  refreshData,
  notify,
  onRequestDelete,
}) {
  const [busyField, setBusyField] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [followUpInput, setFollowUpInput] = useState(() =>
    toDatetimeLocalValue(inquiry.followUpAt),
  )
  const [followUpNoteInput, setFollowUpNoteInput] = useState(inquiry.followUpNote || '')
  const [copiedEmail, setCopiedEmail] = useState(false)

  const runPatch = async (key, payload, okMsg) => {
    if (!token || busyField) return
    setBusyField(key)
    try {
      await patchAdminInquiry(token, inquiry.id, payload)
      await refreshData()
      if (okMsg) notify('ok', okMsg)
    } catch (err) {
      notify('error', err.message || 'Could not update inquiry.')
    } finally {
      setBusyField('')
    }
  }

  const handleStageChange = (stageId) => {
    if (inquiry.status === stageId) return
    runPatch('status', { status: stageId }, `Moved ${inquiry.name} to ${statusLabel(stageId)}.`)
  }

  const handleAddNote = async (e) => {
    e.preventDefault()
    const text = noteInput.trim()
    if (!text) return
    await runPatch('note', { addNote: text }, 'Private note saved.')
    setNoteInput('')
  }

  const handleDeleteNote = (noteId) => {
    runPatch('del-note', { deleteNoteId: noteId }, 'Private note removed.')
  }

  const handleSaveReminder = (e) => {
    e.preventDefault()
    if (!followUpInput) {
      runPatch('reminder', { followUpAt: null, followUpNote: '' }, 'Follow-up reminder cleared.')
      return
    }
    const iso = new Date(followUpInput).toISOString()
    runPatch(
      'reminder',
      { followUpAt: iso, followUpNote: followUpNoteInput.trim() },
      'Follow-up reminder saved.',
    )
  }

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(inquiry.email)
      setCopiedEmail(true)
      window.setTimeout(() => setCopiedEmail(false), 1800)
    } catch {
      notify('error', 'Could not copy email.')
    }
  }

  const waDigits = normalizePhoneForWhatsApp(inquiry.phone)
  const waGreeting = `Assalam-o-Alaikum ${inquiry.name}, this is Syed Ahmad from ${brand.name}. Thank you for reaching out regarding ${inquiry.service || 'your project'}. Let's discuss your requirements!`
  const waUrl = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waGreeting)}` : ''

  const mailSubject = `Re: ${inquiry.service || 'Your Project Inquiry'} — ${brand.name}`
  const mailBody = `Hi ${inquiry.name},\n\nThank you for contacting ${brand.name} regarding ${inquiry.service || 'your project'}.\n\nI have reviewed your project details and would love to discuss the next steps with you.\n\nBest regards,\nSyed Ahmad Mohayyudin\n${brand.name}`
  const mailUrl = `mailto:${inquiry.email}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`

  const overdue = isFollowUpOverdue(inquiry.followUpAt)
  const notes = inquiry.notesHistory || []
  const currentStepIdx = PIPELINE_STEPS.findIndex((s) => s.id === inquiry.status)
  const createdFormatted = formatAdminDate(inquiry.createdAt)
  const updatedFormatted = inquiry.lastContactedAt ? formatAdminDate(inquiry.lastContactedAt) : ''
  const showUpdated = Boolean(updatedFormatted && updatedFormatted !== createdFormatted)

  const extraMeta = [
    inquiry.company ? { label: 'Company', value: inquiry.company } : null,
    inquiry.industry ? { label: 'Industry', value: inquiry.industry } : null,
    inquiry.project ? { label: 'Project Ref', value: inquiry.project } : null,
  ].filter(Boolean)

  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
      {/* Spam Banner */}
      {inquiry.isSpam && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-400/30 bg-rose-500/10 px-5 py-3 text-[13px] text-rose-300 [html[data-theme='light']_&]:text-rose-800">
          <span>
            <strong>Flagged as Spam</strong>
            {inquiry.spamReason ? ` — ${inquiry.spamReason}` : ''}
          </span>
          <button
            type="button"
            disabled={Boolean(busyField)}
            onClick={() => runPatch('spam', { isSpam: false }, `${inquiry.name} restored to New inquiries.`)}
            className="rounded-[7px] border border-rose-400/40 bg-canvas px-3 py-1 text-[12px] font-semibold text-foreground hover:border-brand"
          >
            Not Spam (Restore)
          </button>
        </div>
      )}

      {/* Executive Client Header */}
      <div className="border-b border-line bg-canvas/35 px-5 py-5 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              aria-hidden="true"
              className="grid h-11 w-11 shrink-0 place-content-center rounded-[11px] border border-brand/30 bg-brand/12 font-display text-[14px] font-extrabold tracking-tight text-accent-text"
            >
              {getInitials(inquiry.name)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-display text-[19px] font-extrabold tracking-[-0.02em] text-foreground sm:text-[20px]">
                  {inquiry.name}
                </h3>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider ${statusBadgeClass(
                    inquiry.status,
                  )}`}
                >
                  <StatusDot status={inquiry.status} />
                  <span>{statusLabel(inquiry.status)}</span>
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-secondary">
                <ClockIcon className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span>
                  Received {createdFormatted}
                  {showUpdated ? ` · Updated ${updatedFormatted}` : ''}
                </span>
              </p>
            </div>
          </div>

          {/* Uniform Horizontal Action Toolbar */}
          <div className="flex shrink-0 items-center gap-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] border border-emerald-400/35 bg-emerald-500/14 px-3.5 text-[13px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500 hover:text-navy [html[data-theme='light']_&]:border-emerald-600/30 [html[data-theme='light']_&]:bg-emerald-50 [html[data-theme='light']_&]:text-emerald-800 [html[data-theme='light']_&]:hover:bg-emerald-600 [html[data-theme='light']_&]:hover:text-white"
              >
                <ChatIcon />
                <span>WhatsApp</span>
              </a>
            )}
            <a
              href={mailUrl}
              className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] bg-brand px-3.5 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
            >
              <MailIcon />
              <span>Email Reply</span>
            </a>
          </div>
        </div>

        {/* Clean Contact Details Bar (No awkward mid-line dot wrapping) */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="inline-flex max-w-full items-center gap-2 rounded-[8px] border border-line bg-surface px-2.5 py-1.5 text-[12.5px] text-foreground">
            <MailIcon className="h-3.5 w-3.5 shrink-0 text-secondary" />
            <span className="truncate">{inquiry.email}</span>
            <button
              type="button"
              onClick={handleCopyEmail}
              title="Copy email address"
              className="inline-flex items-center gap-1 rounded border border-line bg-canvas px-1.5 py-0.5 text-[11px] font-semibold text-accent-text transition-colors hover:border-brand"
            >
              {copiedEmail ? <CheckIcon className="h-3 w-3" /> : <CopyIcon className="h-3 w-3" />}
              <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {inquiry.phone && (
            <div className="inline-flex items-center gap-1.5 rounded-[8px] border border-line bg-surface px-2.5 py-1.5 text-[12.5px] font-medium text-foreground">
              <PhoneIcon className="h-3.5 w-3.5 shrink-0 text-secondary" />
              <span className="tabular-nums">{inquiry.phone}</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Body */}
      <div className="space-y-5 p-5 sm:p-6">
        {/* Connected Client Journey Pipeline */}
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-secondary">
              Client Journey Pipeline
            </p>
            <button
              type="button"
              disabled={Boolean(busyField)}
              onClick={() => handleStageChange('lost')}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                inquiry.status === 'lost'
                  ? statusBadgeClass('lost')
                  : 'border-line bg-canvas text-secondary hover:border-rose-400/50 hover:text-rose-400'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" aria-hidden="true" />
              <span>{inquiry.status === 'lost' ? 'Marked Lost' : 'Mark Lost'}</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="Client journey stages"
            className="grid grid-cols-2 gap-1.5 rounded-[11px] border border-line bg-canvas/70 p-1.5 sm:grid-cols-5"
          >
            {PIPELINE_STEPS.map((stage, idx) => {
              const active = inquiry.status === stage.id
              const completed = currentStepIdx > idx && inquiry.status !== 'lost'
              return (
                <button
                  key={stage.id}
                  type="button"
                  disabled={Boolean(busyField)}
                  onClick={() => handleStageChange(stage.id)}
                  title={stage.fullLabel || stage.label}
                  className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-[8px] border px-2 text-[12px] font-semibold transition-all disabled:opacity-50 ${
                    active
                      ? `${statusBadgeClass(stage.id)} shadow-xs`
                      : completed
                        ? 'border-line/80 bg-surface/80 text-foreground/90 hover:border-line-strong'
                        : 'border-transparent bg-transparent text-secondary hover:bg-surface/60 hover:text-foreground'
                  }`}
                >
                  {completed ? (
                    <CheckIcon className="h-3 w-3 shrink-0 text-emerald-400" />
                  ) : (
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${stage.dot}`} aria-hidden="true" />
                  )}
                  <span className="truncate">{stage.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Clean 3-Column Lead Summary Strip */}
        <div className="overflow-hidden rounded-[11px] border border-line bg-canvas/55">
          <dl className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-4 py-3">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                Required Service
              </dt>
              <dd className="mt-1 text-[13.5px] font-semibold text-foreground">
                {inquiry.service || 'General Inquiry'}
              </dd>
            </div>

            <div className="px-4 py-3">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                Estimated Budget
              </dt>
              <dd
                className={`mt-1 text-[13.5px] font-semibold ${
                  inquiry.budget ? 'text-accent-text' : 'font-normal text-secondary'
                }`}
              >
                {inquiry.budget || 'Not specified'}
              </dd>
            </div>

            <div className="px-4 py-3">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                WhatsApp / Phone
              </dt>
              <dd
                className={`mt-1 text-[13.5px] tabular-nums ${
                  inquiry.phone ? 'font-semibold text-foreground' : 'text-secondary'
                }`}
              >
                {inquiry.phone || 'Not provided'}
              </dd>
            </div>
          </dl>

          {extraMeta.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-line bg-surface/40 px-4 py-2.5 text-[12px]">
              {extraMeta.map((item) => (
                <span key={item.label} className="text-secondary">
                  <strong className="font-semibold text-foreground">{item.label}:</strong> {item.value}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Project Brief / Message */}
        <div className="rounded-[11px] border border-line bg-canvas/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-secondary">
            Project Details
          </p>
          <p className="mt-2.5 border-l-2 border-brand/60 pl-3.5 whitespace-pre-wrap text-[14px] leading-[1.65] text-foreground">
            {inquiry.message}
          </p>
        </div>

        {/* Follow-Up Reminder */}
        <form
          onSubmit={handleSaveReminder}
          className="space-y-3 rounded-[11px] border border-line bg-canvas/55 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                Follow-Up Reminder
              </p>
              {inquiry.followUpAt && (
                <p
                  className={`mt-0.5 text-[12px] font-medium ${
                    overdue ? 'text-rose-400' : 'text-emerald-400 [html[data-theme="light"]_&]:text-emerald-700'
                  }`}
                >
                  {overdue ? 'Overdue: ' : 'Scheduled: '}
                  {formatAdminDate(inquiry.followUpAt)}
                  {inquiry.followUpNote ? ` — ${inquiry.followUpNote}` : ''}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Tomorrow', days: 1 },
                { label: '+3 Days', days: 3 },
                { label: 'Next Week', days: 7 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setFollowUpInput(buildPresetDatetime(preset.days, 11))}
                  className="rounded-md border border-line bg-surface px-2.5 py-1 text-[11.5px] font-medium text-secondary transition-colors hover:border-brand hover:text-foreground"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="datetime-local"
              aria-label="Follow-up reminder date and time"
              value={followUpInput}
              onChange={(e) => setFollowUpInput(e.target.value)}
              className={adminInputCls}
            />
            <input
              type="text"
              aria-label="Follow-up reminder note"
              value={followUpNoteInput}
              onChange={(e) => setFollowUpNoteInput(limitWords(e.target.value, WORD_LIMITS.crmReminder))}
              placeholder={`Reminder note (max ${WORD_LIMITS.crmReminder} words)`}
              className={adminInputCls}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busyField === 'reminder'}
              className="min-h-[36px] rounded-[8px] bg-brand px-3.5 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-50"
            >
              {busyField === 'reminder' ? 'Saving...' : 'Save Reminder'}
            </button>
            {inquiry.followUpAt && (
              <button
                type="button"
                disabled={busyField === 'reminder'}
                onClick={() => {
                  setFollowUpInput('')
                  setFollowUpNoteInput('')
                  runPatch('reminder', { followUpAt: null, followUpNote: '' }, 'Follow-up reminder cleared.')
                }}
                className="min-h-[36px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-secondary hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {/* Private Internal Notes */}
        <div className="space-y-3 rounded-[11px] border border-line bg-canvas/55 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
              Private Notes ({notes.length})
            </p>
            <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(noteInput), WORD_LIMITS.crmNote)}`}>
              {countWords(noteInput)} / {WORD_LIMITS.crmNote} words
            </span>
          </div>

          <form onSubmit={handleAddNote} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(limitWords(e.target.value, WORD_LIMITS.crmNote))}
              placeholder="Add internal note (call summary, quoted price, next step)..."
              aria-label="Add private note"
              className={adminInputCls}
            />
            <button
              type="submit"
              disabled={busyField === 'note' || !noteInput.trim()}
              className="h-[44px] shrink-0 rounded-[10px] border border-line-strong bg-surface px-4 text-[13px] font-semibold text-accent-text transition-colors hover:border-brand disabled:opacity-45"
            >
              {busyField === 'note' ? 'Saving...' : '+ Add Note'}
            </button>
          </form>

          {notes.length > 0 ? (
            <ul className="space-y-2">
              {[...notes].reverse().map((note) => (
                <li
                  key={note.id}
                  className="flex items-start justify-between gap-3 rounded-[9px] border border-line bg-surface px-3.5 py-2.5 text-[13px]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-pre-wrap text-foreground">{note.text}</p>
                    <p className="mt-1 text-[11px] text-secondary">
                      {note.author} · {formatAdminDate(note.createdAt)}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label="Delete note"
                      onClick={() => handleDeleteNote(note.id)}
                      className="shrink-0 text-[11.5px] font-medium text-secondary hover:text-rose-400"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12.5px] text-secondary">
              No private notes yet. Notes saved here are internal and never visible to clients.
            </p>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <button
            type="button"
            disabled={Boolean(busyField)}
            onClick={() =>
              runPatch(
                'spam',
                { isSpam: !inquiry.isSpam },
                inquiry.isSpam
                  ? `${inquiry.name} restored from Spam.`
                  : `${inquiry.name} moved to Spam.`,
              )
            }
            className="min-h-[36px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-secondary transition-colors hover:border-amber-400/50 hover:text-amber-300"
          >
            {inquiry.isSpam ? 'Restore (Not Spam)' : 'Mark as Spam'}
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={() => onRequestDelete(inquiry)}
              className="min-h-[36px] rounded-[8px] border border-rose-400/35 px-3 text-[12.5px] font-semibold text-rose-400 transition-colors hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
            >
              Delete Inquiry
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AdminInquiriesPage() {
  const { token, overview, refreshData, notify } = useOutletContext()
  const { can } = usePermissions()
  const canDeleteInquiries = can(PERMISSIONS.INQUIRIES_DELETE)
  const [searchParams, setSearchParams] = useSearchParams()

  const rawParamStatus = (searchParams.get('status') || 'all').toLowerCase()
  const normalizedParamStatus =
    rawParamStatus === 'converted'
      ? 'won'
      : rawParamStatus === 'replied'
        ? 'contacted'
        : rawParamStatus
  const statusFilter = FILTER_TABS.some((t) => t.id === normalizedParamStatus)
    ? normalizedParamStatus
    : 'all'
  const queryId = searchParams.get('id') || ''

  const [search, setSearch] = useState('')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [selectedId, setSelectedId] = useState(queryId)
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    onConfirm: null,
  })
  const [confirmBusy, setConfirmBusy] = useState(false)

  const allMessages = useMemo(() => overview?.messages || [], [overview?.messages])

  const counts = useMemo(() => {
    const nonSpam = allMessages.filter((m) => !m.isSpam && m.status !== 'spam')
    const spam = allMessages.length - nonSpam.length
    return {
      all: nonSpam.length,
      new: nonSpam.filter((m) => m.status === 'new').length,
      contacted: nonSpam.filter((m) => m.status === 'contacted').length,
      proposal_sent: nonSpam.filter((m) => m.status === 'proposal_sent').length,
      negotiation: nonSpam.filter((m) => m.status === 'negotiation').length,
      won: nonSpam.filter((m) => m.status === 'won').length,
      lost: nonSpam.filter((m) => m.status === 'lost').length,
      followup: nonSpam.filter((m) => Boolean(m.followUpAt)).length,
      dueFollowups: nonSpam.filter((m) => isFollowUpDue(m.followUpAt)).length,
      activePipeline: nonSpam.filter((m) =>
        ['contacted', 'proposal_sent', 'negotiation'].includes(m.status),
      ).length,
      spam,
    }
  }, [allMessages])

  const serviceOptions = useMemo(() => {
    const set = new Set(allMessages.map((m) => m.service).filter(Boolean))
    return Array.from(set).sort()
  }, [allMessages])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = allMessages.filter((item) => {
      const isItemSpam = Boolean(item.isSpam || item.status === 'spam')
      if (statusFilter === 'spam') {
        if (!isItemSpam) return false
      } else {
        if (isItemSpam) return false
        if (statusFilter === 'followup') {
          if (!item.followUpAt) return false
        } else if (statusFilter !== 'all' && item.status !== statusFilter) {
          return false
        }
      }

      if (serviceFilter !== 'all' && item.service !== serviceFilter) return false
      if (!q) return true

      const notesText = (item.notesHistory || []).map((n) => n.text).join(' ').toLowerCase()
      return (
        (item.name || '').toLowerCase().includes(q) ||
        (item.email || '').toLowerCase().includes(q) ||
        (item.phone || '').toLowerCase().includes(q) ||
        (item.service || '').toLowerCase().includes(q) ||
        (item.budget || '').toLowerCase().includes(q) ||
        (item.company || '').toLowerCase().includes(q) ||
        (item.message || '').toLowerCase().includes(q) ||
        notesText.includes(q)
      )
    })

    const sorted = [...list]
    if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    } else if (sortBy === 'followup') {
      sorted.sort((a, b) => {
        if (!a.followUpAt && !b.followUpAt) return new Date(b.createdAt) - new Date(a.createdAt)
        if (!a.followUpAt) return 1
        if (!b.followUpAt) return -1
        return new Date(a.followUpAt) - new Date(b.followUpAt)
      })
    } else {
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }
    return sorted
  }, [allMessages, statusFilter, serviceFilter, search, sortBy])

  const activeId = selectedId || queryId
  const selected = filtered.find((m) => m.id === activeId) || filtered[0] || null

  const setFilter = (nextStatus) => {
    if (nextStatus === 'all') setSearchParams({}, { replace: true })
    else setSearchParams({ status: nextStatus }, { replace: true })
  }

  const handleExportCsv = () => {
    if (!filtered.length) {
      notify('error', 'No inquiries available to export in this view.')
      return
    }
    exportInquiriesCsv(filtered)
    notify('ok', `Exported ${filtered.length} inquiry record(s) to CSV.`)
  }

  const requestDeleteInquiry = (inquiry) => {
    setConfirmState({
      open: true,
      title: 'Delete Client Inquiry?',
      description: `Permanently delete the inquiry from "${inquiry.name}" (${inquiry.email})? This cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      onConfirm: async () => {
        setConfirmBusy(true)
        try {
          await deleteAdminInquiry(token, inquiry.id)
          if (selectedId === inquiry.id) setSelectedId('')
          setConfirmState((s) => ({ ...s, open: false }))
          await refreshData()
          notify('ok', 'Inquiry deleted.')
        } catch (err) {
          notify('error', err.message || 'Could not delete inquiry.')
        } finally {
          setConfirmBusy(false)
        }
      },
    })
  }

  const requestClearSpam = () => {
    if (!counts.spam) return
    setConfirmState({
      open: true,
      title: `Clear ${counts.spam} Spam Inquiry(s)?`,
      description: 'All inquiries currently marked as Spam will be permanently deleted.',
      confirmLabel: 'Clear All Spam',
      onConfirm: async () => {
        setConfirmBusy(true)
        try {
          const res = await clearAdminSpamInquiries(token)
          setConfirmState((s) => ({ ...s, open: false }))
          await refreshData()
          notify('ok', `Cleared ${res.deletedCount || counts.spam} spam inquiry(s).`)
        } catch (err) {
          notify('error', err.message || 'Could not clear spam.')
        } finally {
          setConfirmBusy(false)
        }
      },
    })
  }

  return (
    <div className="space-y-5">
      {/* 1. HEADER + EXPORT CSV & SPAM ACTIONS */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[22px]">
            Client Inquiries — CRM
          </h2>
          <p className="mt-0.5 text-[13.5px] text-secondary">
            Track website leads from first inquiry through proposal, negotiation, and conversion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canDeleteInquiries && counts.spam > 0 && (
            <button
              type="button"
              onClick={requestClearSpam}
              className="inline-flex min-h-[38px] items-center justify-center rounded-[9px] border border-rose-400/40 bg-surface px-3.5 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
            >
              Clear Spam ({counts.spam})
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
          >
            <span>Export CSV ↓</span>
          </button>
        </div>
      </div>

      {/* 2. COMPACT CRM PIPELINE KPIs */}
      <section aria-label="CRM summary metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter('new')}
          className="rounded-[12px] border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-amber-400/50"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-400 [html[data-theme='light']_&]:text-amber-700">
            New Leads
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {counts.new}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter('contacted')}
          className="rounded-[12px] border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-sky-400/50"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-400 [html[data-theme='light']_&]:text-sky-700">
            Active Pipeline
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {counts.activePipeline}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter('won')}
          className="rounded-[12px] border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-emerald-400/50"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
            Won / Converted
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {counts.won}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter('followup')}
          className="rounded-[12px] border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-brand/50"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
            Follow-ups Due
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {counts.dueFollowups}
          </p>
        </button>
      </section>

      {/* 3. SEARCH, FILTERS & PIPELINE STAGE TABS */}
      <section className="space-y-3 rounded-[12px] border border-line bg-surface p-3.5 sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, email, WhatsApp, service, notes..."
              aria-label="Search client inquiries"
              className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3.5 text-[14px] text-foreground outline-none placeholder:text-secondary/70 focus:border-brand"
            />
          </div>

          <select
            aria-label="Filter by required service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none focus:border-brand"
          >
            <option value="all">All Services</option>
            {serviceOptions.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort inquiries"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none focus:border-brand"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="followup">Follow-up Soonest</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5 border-t border-line pt-3">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.id
            const tabCount = counts[tab.id] || 0
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'bg-brand font-semibold text-navy'
                    : 'border border-line bg-canvas text-secondary hover:border-line-strong hover:text-foreground'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1 text-[11px] tabular-nums ${
                    active ? 'bg-navy/15 text-navy' : 'bg-surface text-secondary'
                  }`}
                >
                  {tabCount}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* 4. MASTER-DETAIL CRM WORKSPACE (4 / 8 PROPORTION FOR CLEAN HORIZONTAL HEADER) */}
      {!filtered.length ? (
        <div className="rounded-[12px] border border-line bg-surface px-5 py-12 text-center">
          <p className="font-display text-[17px] font-bold text-foreground">
            No inquiries in this view yet.
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-secondary">
            When visitors submit the contact form on your website, their details automatically appear here in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Client Inbox Rail (Left Column) */}
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface lg:sticky lg:top-[84px] lg:col-span-4">
            <div className="flex items-center justify-between border-b border-line bg-canvas/55 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
              <span>Leads ({filtered.length})</span>
              <span>Stage</span>
            </div>

            <ul data-lenis-prevent className="admin-scroll max-h-[65vh] divide-y divide-line overflow-y-auto overscroll-contain">
              {filtered.map((item) => {
                const active = selected?.id === item.id
                const due = isFollowUpDue(item.followUpAt)
                const overdue = isFollowUpOverdue(item.followUpAt)

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`relative block w-full border-l-2 px-4 py-3.5 text-left transition-colors ${
                        active
                          ? 'border-l-brand bg-brand/8'
                          : 'border-l-transparent hover:bg-canvas/50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 grid h-8 w-8 shrink-0 place-content-center rounded-[8px] border text-[11px] font-bold ${
                            active
                              ? 'border-brand/40 bg-brand/15 text-accent-text'
                              : 'border-line bg-canvas text-secondary'
                          }`}
                        >
                          {getInitials(item.name)}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate font-display text-[14px] font-bold text-foreground">
                              {item.name}
                            </p>
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusBadgeClass(
                                item.status,
                              )}`}
                            >
                              <StatusDot status={item.status} />
                              <span>{statusLabel(item.status)}</span>
                            </span>
                          </div>

                          <p className="mt-0.5 truncate text-[12px] font-medium text-accent-text">
                            {item.service || 'General Inquiry'}
                          </p>

                          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px] text-secondary">
                            <span className="truncate">{item.email}</span>
                            <span className="shrink-0 tabular-nums opacity-80">
                              {formatShortDate(item.createdAt)}
                            </span>
                          </div>

                          {(item.budget || item.followUpAt || item.notesHistory?.length > 0) && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                              {item.budget && (
                                <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-medium text-foreground">
                                  {item.budget}
                                </span>
                              )}
                              {item.followUpAt && (
                                <span
                                  className={`rounded border px-1.5 py-0.5 font-semibold ${
                                    overdue
                                      ? 'border-rose-400/40 bg-rose-500/12 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
                                      : due
                                        ? 'border-amber-400/40 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
                                        : 'border-line bg-canvas text-secondary'
                                  }`}
                                >
                                  Follow-up {formatShortDate(item.followUpAt)}
                                </span>
                              )}
                              {item.notesHistory?.length > 0 && (
                                <span className="rounded border border-line bg-canvas px-1.5 py-0.5 text-secondary">
                                  {item.notesHistory.length} note{item.notesHistory.length === 1 ? '' : 's'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* CRM Detail Workspace (Right Column) */}
          <div className="lg:col-span-8">
            {selected && (
              <InquiryDetailPanel
                key={selected.id}
                inquiry={selected}
                token={token}
                canDelete={canDeleteInquiries}
                refreshData={refreshData}
                notify={notify}
                onRequestDelete={requestDeleteInquiry}
              />
            )}
          </div>
        </div>
      )}

      {/* Accessible Confirmation Dialog */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        tone="danger"
        busy={confirmBusy}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
