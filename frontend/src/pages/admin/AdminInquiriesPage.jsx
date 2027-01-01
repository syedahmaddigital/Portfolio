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
import { ConfirmDialog } from './projects/ProjectModals.jsx'

const JOURNEY_STAGES = [
  { id: 'new', label: 'New', dot: 'bg-amber-400' },
  { id: 'contacted', label: 'Contacted', dot: 'bg-sky-400' },
  { id: 'proposal_sent', label: 'Proposal Sent', dot: 'bg-indigo-400' },
  { id: 'negotiation', label: 'Negotiation', dot: 'bg-orange-400' },
  { id: 'won', label: 'Won', dot: 'bg-emerald-400' },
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

function normalizePhoneForWhatsApp(phone) {
  const digits = String(phone || '').replace(/[^0-9]/g, '')
  if (!digits) return ''
  // Convert Pakistani local 03XXXXXXXXX -> 923XXXXXXXXX cleanly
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
  return <span className={`inline-block h-1.5 w-1.5 rounded-full ${dotCls}`} aria-hidden="true" />
}

function InquiryDetailPanel({
  inquiry,
  token,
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

  return (
    <div className="space-y-5 rounded-[14px] border border-line bg-surface p-4 sm:p-6">
      {/* Spam Notice Banner */}
      {inquiry.isSpam && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300 [html[data-theme='light']_&]:text-rose-800">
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

      {/* Client Header + Direct Reply Actions */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[20px] font-extrabold tracking-[-0.02em] text-foreground">
              {inquiry.name}
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusBadgeClass(
                inquiry.status,
              )}`}
            >
              <StatusDot status={inquiry.status} />
              <span>{statusLabel(inquiry.status)}</span>
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-secondary">
            <span>{inquiry.email}</span>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="text-[12px] font-semibold text-accent-text hover:underline"
            >
              {copiedEmail ? 'Copied!' : 'Copy'}
            </button>
            {inquiry.phone && <span>· {inquiry.phone}</span>}
          </div>

          <p className="mt-1 text-[12px] text-secondary">
            Received {formatAdminDate(inquiry.createdAt)}
            {inquiry.lastContactedAt
              ? ` · Last updated ${formatAdminDate(inquiry.lastContactedAt)}`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] bg-emerald-500 px-3.5 text-[13px] font-semibold text-navy transition-colors hover:bg-emerald-400"
            >
              <span>WhatsApp ↗</span>
            </a>
          )}
          <a
            href={mailUrl}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] bg-brand px-3.5 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
          >
            <span>Email Reply ↗</span>
          </a>
        </div>
      </div>

      {/* Interactive Client Journey Pipeline */}
      <div>
        <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
          Client Journey Pipeline
        </p>
        <div
          role="group"
          aria-label="Client journey stages"
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-3"
        >
          {JOURNEY_STAGES.map((stage) => {
            const active = inquiry.status === stage.id
            return (
              <button
                key={stage.id}
                type="button"
                disabled={Boolean(busyField)}
                onClick={() => handleStageChange(stage.id)}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-[8px] border px-2.5 text-[12.5px] font-semibold transition-colors disabled:opacity-50 ${
                  active
                    ? statusBadgeClass(stage.id)
                    : 'border-line bg-canvas text-secondary hover:border-line-strong hover:text-foreground'
                }`}
              >
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${stage.dot}`} aria-hidden="true" />
                <span>{stage.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Lead Information Grid */}
      <dl className="grid grid-cols-2 gap-3 rounded-[11px] border border-line bg-canvas/70 p-3.5 text-[13px] sm:grid-cols-3">
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-secondary">Required Service</dt>
          <dd className="mt-0.5 font-semibold text-foreground">{inquiry.service || 'General Inquiry'}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-secondary">Budget</dt>
          <dd className="mt-0.5 font-semibold text-accent-text">{inquiry.budget || 'Not specified'}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-secondary">WhatsApp / Phone</dt>
          <dd className="mt-0.5 font-medium text-foreground">{inquiry.phone || '—'}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-secondary">Company</dt>
          <dd className="mt-0.5 font-medium text-foreground">{inquiry.company || '—'}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-secondary">Industry</dt>
          <dd className="mt-0.5 font-medium text-foreground">{inquiry.industry || '—'}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wider text-secondary">Project Ref</dt>
          <dd className="mt-0.5 font-medium text-foreground">{inquiry.project || '—'}</dd>
        </div>
      </dl>

      {/* Project Details */}
      <div className="rounded-[11px] border border-line bg-canvas p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
          Project Details
        </p>
        <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-foreground">
          {inquiry.message}
        </p>
      </div>

      {/* Follow-Up Reminder */}
      <form
        onSubmit={handleSaveReminder}
        className="space-y-3 rounded-[11px] border border-line bg-canvas/70 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-accent-text">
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
            <button
              type="button"
              onClick={() => setFollowUpInput(buildPresetDatetime(1, 11))}
              className="rounded-md border border-line bg-surface px-2 py-1 text-[11.5px] font-medium text-secondary hover:border-brand hover:text-foreground"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => setFollowUpInput(buildPresetDatetime(3, 11))}
              className="rounded-md border border-line bg-surface px-2 py-1 text-[11.5px] font-medium text-secondary hover:border-brand hover:text-foreground"
            >
              +3 Days
            </button>
            <button
              type="button"
              onClick={() => setFollowUpInput(buildPresetDatetime(7, 11))}
              className="rounded-md border border-line bg-surface px-2 py-1 text-[11.5px] font-medium text-secondary hover:border-brand hover:text-foreground"
            >
              Next Week
            </button>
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
      <div className="space-y-3 rounded-[11px] border border-line bg-canvas/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-accent-text">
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
            placeholder="Add internal note (call summary, quoted price, next action)..."
            aria-label="Add private note"
            className={adminInputCls}
          />
          <button
            type="submit"
            disabled={busyField === 'note' || !noteInput.trim()}
            className="h-[44px] shrink-0 rounded-[10px] border border-line-strong bg-surface px-4 text-[13px] font-semibold text-accent-text hover:border-brand disabled:opacity-45"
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
                <button
                  type="button"
                  aria-label="Delete note"
                  onClick={() => handleDeleteNote(note.id)}
                  className="shrink-0 text-[11.5px] font-medium text-secondary hover:text-rose-400"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12.5px] text-secondary">
            No private notes yet. Notes added here are visible only inside the admin dashboard.
          </p>
        )}
      </div>

      {/* Footer Danger & Spam Controls */}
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
          className="min-h-[36px] rounded-[8px] border border-amber-400/40 px-3 text-[12.5px] font-semibold text-amber-300 hover:bg-amber-500/10 [html[data-theme='light']_&]:text-amber-700"
        >
          {inquiry.isSpam ? 'Restore (Not Spam)' : 'Mark as Spam'}
        </button>

        <button
          type="button"
          onClick={() => onRequestDelete(inquiry)}
          className="min-h-[36px] rounded-[8px] border border-rose-400/40 px-3 text-[12.5px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
        >
          Delete Inquiry
        </button>
      </div>
    </div>
  )
}

export default function AdminInquiriesPage() {
  const { token, overview, refreshData, notify } = useOutletContext()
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
    const byStatus = {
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
    return byStatus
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
          {counts.spam > 0 && (
            <button
              type="button"
              onClick={requestClearSpam}
              className="inline-flex min-h-[40px] items-center justify-center rounded-[9px] border border-rose-400/40 bg-surface px-3.5 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
            >
              Clear Spam ({counts.spam})
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
          >
            <span>Export CSV</span>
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

      {/* 4. MASTER-DETAIL CRM WORKSPACE */}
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
          {/* Client List (Left Column) */}
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface lg:col-span-5">
            <div className="grid grid-cols-12 border-b border-line bg-canvas/55 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
              <span className="col-span-7">Client &amp; Service</span>
              <span className="col-span-5 text-right">Status</span>
            </div>

            <ul className="divide-y divide-line">
              {filtered.map((item) => {
                const active = selected?.id === item.id
                const due = isFollowUpDue(item.followUpAt)
                const overdue = isFollowUpOverdue(item.followUpAt)

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`block w-full px-4 py-3.5 text-left transition-colors ${
                        active ? 'bg-brand/10' : 'hover:bg-canvas/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-display text-[14.5px] font-bold text-foreground">
                            {item.name}
                          </p>
                          <p className="mt-0.5 truncate text-[12.5px] text-accent-text">
                            {item.service || 'General Inquiry'}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide ${statusBadgeClass(
                            item.status,
                          )}`}
                        >
                          <StatusDot status={item.status} />
                          <span>{statusLabel(item.status)}</span>
                        </span>
                      </div>

                      <p className="mt-1 truncate text-[12px] text-secondary">
                        {item.email}
                        {item.phone ? ` · ${item.phone}` : ''}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-secondary">
                        <div className="flex flex-wrap items-center gap-1.5">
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
                            <span className="rounded border border-line bg-canvas px-1.5 py-0.5">
                              {item.notesHistory.length} note{item.notesHistory.length === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>
                        <span className="tabular-nums">{formatShortDate(item.createdAt)}</span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* CRM Detail Workspace (Right Column) */}
          <div className="lg:col-span-7">
            {selected && (
              <InquiryDetailPanel
                key={selected.id}
                inquiry={selected}
                token={token}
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
