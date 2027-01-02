import { useEffect, useId, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useOutletContext } from 'react-router-dom'
import { useModalLock } from './useModalLock.js'
import { formatAdminDate, formatRelativeTime, statusLabel } from './adminUtils.js'
import {
  PERMISSIONS,
  PermissionGuard,
  ProtectedAction,
  ViewOnlyBadge,
  usePermissions,
} from './permissions/index.js'
import { AdminBadge, AdminCard } from './ui/AdminUI.jsx'

function KpiIcon({ id }) {
  const cls = 'h-[18px] w-[18px]'
  switch (id) {
    case 'projects':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
        </svg>
      )
    case 'team':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'services':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
          <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
          <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
        </svg>
      )
    case 'inquiries':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      )
    case 'converted':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      )
    case 'blogs':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8M8 11h6" />
        </svg>
      )
    default:
      return null
  }
}

// Classify activity into semantic visual buckets with distinct icons and colors
function classifyActivity(act = {}) {
  const action = String(act.action || '')
  const category = String(act.category || '').toLowerCase()

  if (/signed in|logged in|login|sign-in/i.test(action)) {
    return {
      kind: 'login',
      group: 'auth',
      tone: 'border-blue-500/25 bg-blue-500/12 text-blue-400 [html[data-theme="light"]_&]:text-blue-600',
    }
  }
  if (/activat|reactivat|accepted|verified|invited/i.test(action)) {
    return {
      kind: 'activation',
      group: 'auth',
      tone: 'border-emerald-500/25 bg-emerald-500/12 text-emerald-400 [html[data-theme="light"]_&]:text-emerald-600',
    }
  }
  if (/password|recovery|2fa|two-factor|two-step/i.test(action)) {
    return {
      kind: 'password',
      group: 'auth',
      tone: 'border-amber-500/25 bg-amber-500/12 text-amber-400 [html[data-theme="light"]_&]:text-amber-600',
    }
  }
  if (/suspend|disabl|revok|delet|remov|ban/i.test(action)) {
    return {
      kind: 'suspend',
      group: 'auth',
      tone: 'border-rose-500/25 bg-rose-500/12 text-rose-400 [html[data-theme="light"]_&]:text-rose-600',
    }
  }
  if (['project', 'service', 'team', 'blog', 'media', 'homepage', 'inquiry'].includes(category)) {
    return {
      kind: category === 'inquiry' ? 'inquiry' : 'content',
      group: 'content',
      tone: 'border-[#22D3EE]/25 bg-[#22D3EE]/12 text-[#22D3EE] [html[data-theme="light"]_&]:text-[#08647C]',
    }
  }
  return {
    kind: 'general',
    group: 'system',
    tone: 'border-line-strong bg-canvas-subtle text-secondary',
  }
}

function ActivityGlyph({ kind }) {
  const cls = 'h-3.5 w-3.5'
  switch (kind) {
    case 'login':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
      )
    case 'activation':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      )
    case 'password':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="m21 2-9.6 9.6" />
          <path d="m15.5 7.5 3 3L22 7l-3-3" />
        </svg>
      )
    case 'suspend':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
        </svg>
      )
    case 'inquiry':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-10 6L2 7" />
        </svg>
      )
    case 'content':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      )
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      )
  }
}

// Convert raw technical enum tokens into clean, human-friendly labels
function formatActivityDetail(raw = '') {
  if (!raw) return ''
  let text = String(raw).trim()
  text = text.replace(/\(\s*(?:SUPER_ADMIN|Super Admin)\s*\)/gi, '· Super Admin')
  text = text.replace(/\(\s*(?:CO_FOUNDER|Co-Founder)\s*\)/gi, '· Co-Founder')
  text = text.replace(/\(\s*(?:TEAM_MEMBER|Team Member)\s*\)/gi, '· Team Member')
  text = text.replace(/\bSUPER_ADMIN\b/g, 'Super Admin')
  text = text.replace(/\bCO_FOUNDER\b/g, 'Co-Founder')
  text = text.replace(/\bTEAM_MEMBER\b/g, 'Team Member')
  return text.replace(/\s+/g, ' ').trim()
}

function inquiryBadgeTone(status = 'new') {
  switch (String(status).toLowerCase()) {
    case 'new':
      return 'cyan'
    case 'won':
    case 'converted':
      return 'success'
    case 'negotiation':
    case 'proposal_sent':
      return 'warning'
    case 'lost':
    case 'spam':
      return 'danger'
    default:
      return 'default'
  }
}

function getClientInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'CL'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function buildSmoothPath(points, baselineY) {
  if (!points.length) return { line: '', area: '' }
  if (points.length === 1) {
    const p = points[0]
    return {
      line: `M ${p.x} ${p.y}`,
      area: `M ${p.x} ${baselineY} L ${p.x} ${p.y} L ${p.x} ${baselineY} Z`,
    }
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i]
    const p1 = points[i + 1]
    const midX = (p0.x + p1.x) / 2
    d += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
  }

  const last = points[points.length - 1]
  const first = points[0]
  const area = `${d} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`
  return { line: d, area }
}

function MonthlyInquiriesChart({ data = [] }) {
  const gradId = useId().replace(/:/g, '')
  const [range, setRange] = useState('6m')
  const [activeIndex, setActiveIndex] = useState(null)

  const fullSeries = useMemo(() => {
    if (data.length) return data
    return [
      { key: 'm1', label: 'Aug', year: '', count: 0 },
      { key: 'm2', label: 'Sep', year: '', count: 0 },
      { key: 'm3', label: 'Oct', year: '', count: 0 },
      { key: 'm4', label: 'Nov', year: '', count: 0 },
      { key: 'm5', label: 'Dec', year: '', count: 0 },
      { key: 'm6', label: 'Jan', year: '', count: 0 },
    ]
  }, [data])

  const series = useMemo(() => {
    if (range === '3m' && fullSeries.length >= 3) {
      return fullSeries.slice(-3)
    }
    return fullSeries
  }, [fullSeries, range])

  const totalCount = useMemo(
    () => series.reduce((sum, item) => sum + (item.count || 0), 0),
    [series],
  )
  const latestItem = series[series.length - 1]
  const peakItem = useMemo(
    () =>
      series.reduce(
        (best, item) => ((item.count || 0) > (best.count || 0) ? item : best),
        series[0] || { label: '—', count: 0 },
      ),
    [series],
  )

  const rawMax = Math.max(0, ...series.map((item) => item.count || 0))
  const yMax = rawMax <= 4 ? 4 : Math.ceil(rawMax / 2) * 2
  const yTicks = [yMax, yMax / 2, 0]

  const svgW = 1000
  const svgH = 220
  const padY = 12
  const usableH = svgH - padY * 2
  const baselineY = svgH - padY

  const points = useMemo(() => {
    const denom = Math.max(1, series.length - 1)
    return series.map((item, idx) => {
      const pctX = series.length === 1 ? 50 : (idx / denom) * 100
      const x = (pctX / 100) * svgW
      const count = item.count || 0
      const ratioY = count / yMax
      const y = baselineY - ratioY * usableH
      const pctY = (y / svgH) * 100
      return { ...item, idx, x, y, pctX, pctY, count }
    })
  }, [series, baselineY, usableH, yMax])

  const { line, area } = useMemo(() => buildSmoothPath(points, baselineY), [points, baselineY])

  const hoveredPoint =
    activeIndex !== null && points[activeIndex] ? points[activeIndex] : null

  return (
    <AdminCard padding="p-5 sm:p-6" className="flex h-full flex-col justify-between">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground">
            Monthly Inquiries
          </h2>
          <p className="mt-0.5 text-[13px] text-secondary">
            Client leads submitted over the selected timeframe
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center divide-x divide-line rounded-[8px] border border-line bg-canvas/70 text-[12.5px]">
            <div className="px-2.5 py-1.5">
              <span className="text-secondary">Total</span>
              <span className="ml-1.5 font-semibold tabular-nums text-foreground">{totalCount}</span>
            </div>
            <div className="px-2.5 py-1.5">
              <span className="text-secondary">{latestItem?.label || 'Latest'}</span>
              <span className="ml-1.5 font-semibold tabular-nums text-accent-text">
                {latestItem?.count ?? 0}
              </span>
            </div>
            {peakItem && peakItem.count > 0 && (
              <div className="hidden px-2.5 py-1.5 sm:block">
                <span className="text-secondary">Peak</span>
                <span className="ml-1.5 font-semibold tabular-nums text-foreground">
                  {peakItem.label} ({peakItem.count})
                </span>
              </div>
            )}
          </div>

          {fullSeries.length >= 6 && (
            <div
              role="group"
              aria-label="Chart date range"
              className="inline-flex rounded-[8px] border border-line bg-canvas p-0.5 text-[12.5px]"
            >
              {[
                { id: '3m', label: '3M' },
                { id: '6m', label: '6M' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(null)
                    setRange(opt.id)
                  }}
                  aria-pressed={range === opt.id}
                  className={`rounded-[6px] px-2.5 py-1 font-medium transition-colors ${
                    range === opt.id
                      ? 'bg-canvas-subtle text-foreground'
                      : 'text-secondary hover:text-foreground'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full-Width Responsive Area Chart */}
      <div
        className="mt-6 flex flex-1 items-stretch gap-3"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <div
          aria-hidden="true"
          className="flex min-h-[210px] w-6 shrink-0 flex-col justify-between py-2 text-right text-[12px] font-medium text-secondary tabular-nums sm:min-h-[240px]"
        >
          {yTicks.map((tick) => (
            <span key={tick} className="leading-none">
              {tick}
            </span>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-[210px] w-full flex-1 sm:min-h-[240px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex flex-col justify-between py-3"
            >
              {yTicks.map((tick) => (
                <div
                  key={tick}
                  className={`w-full border-t ${
                    tick === 0 ? 'border-line' : 'border-dashed border-line/80'
                  }`}
                />
              ))}
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Monthly client inquiries chart showing ${totalCount} total inquiries`}
              className="absolute inset-0 h-full w-full overflow-visible text-accent-text"
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                  <stop offset="85%" stopColor="currentColor" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={area} fill={`url(#${gradId})`} />
              <path
                d={line}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {hoveredPoint && (
              <div
                aria-hidden="true"
                style={{ left: `${hoveredPoint.pctX}%` }}
                className="pointer-events-none absolute top-2 bottom-2 w-px -translate-x-1/2 border-l border-dashed border-line-strong"
              />
            )}

            {points.map((pt, idx) => {
              const isHovered = activeIndex === idx
              const colW = 100 / Math.max(1, points.length)
              return (
                <div key={pt.key}>
                  <span
                    aria-hidden="true"
                    style={{ left: `${pt.pctX}%`, top: `${pt.pctY}%` }}
                    className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-text transition-all duration-150 ${
                      isHovered
                        ? 'h-3 w-3 bg-accent-text ring-4 ring-[#22D3EE]/20'
                        : pt.count > 0
                          ? 'h-2.5 w-2.5 bg-accent-text'
                          : 'h-2 w-2 bg-surface'
                    }`}
                  />

                  <button
                    type="button"
                    style={{
                      left: `${Math.max(0, pt.pctX - colW / 2)}%`,
                      width: `${colW}%`,
                    }}
                    aria-label={`${pt.label}${pt.year ? ` ${pt.year}` : ''}: ${pt.count} ${
                      pt.count === 1 ? 'inquiry' : 'inquiries'
                    }`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onBlur={() => setActiveIndex(null)}
                    className="absolute inset-y-0 cursor-pointer bg-transparent focus-visible:outline-none"
                  />
                </div>
              )
            })}

            {hoveredPoint && (
              <div
                role="tooltip"
                style={{
                  left: `${Math.min(84, Math.max(16, hoveredPoint.pctX))}%`,
                  top: `${Math.max(16, hoveredPoint.pctY - 12)}%`,
                }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-[9px] border border-line-strong bg-surface px-3 py-2 text-left shadow-[0_12px_28px_rgba(0,0,0,0.4)] [html[data-theme='light']_&]:shadow-[0_10px_24px_rgba(15,23,42,0.12)]"
              >
                <p className="whitespace-nowrap text-[11.5px] font-medium text-secondary">
                  {hoveredPoint.label}
                  {hoveredPoint.year ? ` ${hoveredPoint.year}` : ''}
                </p>
                <p className="mt-0.5 whitespace-nowrap text-[13.5px] font-semibold tabular-nums text-foreground">
                  {hoveredPoint.count} {hoveredPoint.count === 1 ? 'inquiry' : 'inquiries'}
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between text-[12px] font-medium text-secondary">
            {points.map((pt, idx) => (
              <span
                key={pt.key}
                className={`transition-colors ${
                  activeIndex === idx ? 'font-semibold text-foreground' : ''
                }`}
              >
                {pt.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {totalCount === 0 && (
        <p className="mt-3 text-center text-[12.5px] text-secondary">
          No client inquiries recorded in this period yet. Live submissions will appear here automatically.
        </p>
      )}
    </AdminCard>
  )
}

function ActivityHistoryDrawer({ open, onClose, activities = [], isOwnActivity = false }) {
  const [filter, setFilter] = useState('all')
  useModalLock(open)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const filtered = useMemo(() => {
    if (filter === 'all') return activities
    return activities.filter((act) => classifyActivity(act).group === filter)
  }, [activities, filter])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-[140] flex justify-end">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Activity history"
        className="relative z-10 flex h-dvh w-full max-w-[460px] flex-col border-l border-line bg-surface text-foreground shadow-[0_24px_60px_rgba(0,0,0,0.5)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground">
              {isOwnActivity ? 'Your Activity History' : 'Activity History'}
            </h2>
            <p className="mt-0.5 text-[13px] text-secondary">
              {activities.length} recent workspace {activities.length === 1 ? 'event' : 'events'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity drawer"
            className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary transition-colors hover:bg-canvas-subtle hover:text-foreground"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-1.5 border-b border-line px-5 py-3">
          {[
            { id: 'all', label: 'All' },
            { id: 'auth', label: 'Auth & Security' },
            { id: 'content', label: 'Content' },
            { id: 'system', label: 'System' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-[7px] px-2.5 py-1 text-[12.5px] font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-[#22D3EE]/12 text-accent-text'
                  : 'text-secondary hover:bg-canvas-subtle hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div data-lenis-prevent className="admin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {filtered.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-line py-10 text-center text-[13.5px] text-secondary">
              No activity events match this filter.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filtered.map((act) => {
                const meta = classifyActivity(act)
                const cleanDetail = formatActivityDetail(act.detail)
                return (
                  <li key={act.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                    <span
                      className={`mt-0.5 grid h-8 w-8 shrink-0 place-content-center rounded-[8px] border ${meta.tone}`}
                    >
                      <ActivityGlyph kind={meta.kind} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[13.5px] font-medium leading-snug text-foreground">
                          {act.action}
                        </p>
                        <time
                          dateTime={act.createdAt}
                          title={formatAdminDate(act.createdAt)}
                          className="shrink-0 text-[12px] text-secondary tabular-nums"
                        >
                          {formatRelativeTime(act.createdAt)}
                        </time>
                      </div>
                      {cleanDetail && (
                        <p className="mt-0.5 break-words text-[12.5px] leading-relaxed text-secondary">
                          {cleanDetail}
                        </p>
                      )}
                      {act.actorName && (
                        <p className="mt-1 text-[11.5px] text-secondary/75">
                          Performed by {act.actorName}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5">
          <Link
            to="/admin/security?tab=activity"
            onClick={onClose}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-line-strong bg-canvas-subtle px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-[#22D3EE]/50 hover:text-accent-text"
          >
            <span>Open Security Audit Log</span>
            <span aria-hidden="true">→</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-[38px] items-center rounded-[8px] px-3 text-[13px] font-medium text-secondary hover:bg-canvas-subtle hover:text-foreground"
          >
            Close
          </button>
        </div>
      </aside>
    </div>,
    document.body,
  )
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard overview">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded-[8px] bg-surface" />
          <div className="h-4 w-80 animate-pulse rounded-[6px] bg-surface" />
        </div>
        <div className="flex gap-2">
          <div className="h-[38px] w-28 animate-pulse rounded-[8px] bg-surface" />
          <div className="h-[38px] w-36 animate-pulse rounded-[8px] bg-surface" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[126px] animate-pulse rounded-[12px] border border-line bg-surface"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="h-[340px] animate-pulse rounded-[12px] border border-line bg-surface xl:col-span-8" />
        <div className="h-[340px] animate-pulse rounded-[12px] border border-line bg-surface xl:col-span-4" />
      </div>

      <div className="h-[200px] animate-pulse rounded-[12px] border border-line bg-surface" />
    </div>
  )
}

export default function AdminOverviewPage() {
  const { overview, sidebarCollapsed = false } = useOutletContext()
  const { can, canAny } = usePermissions()
  const [activityDrawerOpen, setActivityDrawerOpen] = useState(false)

  if (!overview) {
    return <OverviewSkeleton />
  }

  const stats = overview.stats || {}
  const canReadInquiries = can(PERMISSIONS.INQUIRIES_READ)
  const canReadActivity = canAny([PERMISSIONS.SECURITY_AUDIT_LOGS, PERMISSIONS.SECURITY_OWN_HISTORY])
  const isOwnActivity = overview.activityScope === 'own'

  const messagesCount = stats.messagesCount ?? 0
  const convertedCount = stats.convertedClientsCount ?? 0
  const conversionRate =
    messagesCount > 0 ? Math.round((convertedCount / messagesCount) * 100) : null

  const kpiCards = [
    {
      id: 'projects',
      label: 'Total Projects',
      value: stats.projectsCount ?? 0,
      support: `${stats.featuredCount ?? 0} featured on homepage`,
      to: '/admin/projects',
      permission: PERMISSIONS.PROJECTS_READ,
      iconTone: 'text-secondary group-hover:text-accent-text',
    },
    {
      id: 'team',
      label: 'Total Team Members',
      value: stats.teamCount ?? 0,
      support: 'Active studio profiles',
      to: '/admin/team',
      permission: PERMISSIONS.TEAM_READ,
      iconTone: 'text-secondary group-hover:text-accent-text',
    },
    {
      id: 'services',
      label: 'Total Services',
      value: stats.servicesCount ?? 87,
      support: 'Published across 9 categories',
      to: '/admin/services',
      permission: PERMISSIONS.SERVICES_READ,
      iconTone: 'text-secondary group-hover:text-accent-text',
    },
    {
      id: 'inquiries',
      label: 'New Client Inquiries',
      value: stats.newMessagesCount ?? 0,
      support: `${messagesCount} total inquiries received`,
      to: '/admin/inquiries?status=new',
      permission: PERMISSIONS.INQUIRIES_READ,
      iconTone:
        (stats.newMessagesCount ?? 0) > 0
          ? 'text-accent-text'
          : 'text-secondary group-hover:text-accent-text',
      accentValue: (stats.newMessagesCount ?? 0) > 0,
    },
    {
      id: 'converted',
      label: 'Converted Clients',
      value: convertedCount,
      support:
        conversionRate !== null
          ? `${conversionRate}% of total inquiries`
          : 'Won client engagements',
      to: '/admin/inquiries?status=won',
      permission: PERMISSIONS.INQUIRIES_READ,
      iconTone: 'text-emerald-400 [html[data-theme="light"]_&]:text-emerald-600',
    },
    {
      id: 'blogs',
      label: 'Published Blogs',
      value: stats.publishedBlogsCount ?? 0,
      support: `${stats.blogsCount ?? 0} total articles in CMS`,
      to: '/admin/blogs',
      permission: PERMISSIONS.BLOGS_READ,
      iconTone: 'text-secondary group-hover:text-accent-text',
    },
  ]

  const allActivities = overview.recentActivities || []
  const compactActivities = allActivities.slice(0, 5)
  const recentMessages = (overview.messages || []).slice(0, 6)

  // Stack Chart + Activity below 1280px so neither panel ever cramps;
  // at 1280–1379px use 7/5 for readable activity rows, and 8/4 (65%/35%) at 1380px+ (or 1280px+ collapsed).
  const analyticsGridCls = 'grid grid-cols-1 gap-6 xl:grid-cols-12'
  const chartSpanCls = canReadActivity
    ? sidebarCollapsed
      ? 'min-w-0 xl:col-span-8'
      : 'min-w-0 xl:col-span-7 min-[1380px]:col-span-8'
    : 'min-w-0 xl:col-span-12'
  const activitySpanCls = canReadInquiries
    ? sidebarCollapsed
      ? 'min-w-0 xl:col-span-4'
      : 'min-w-0 xl:col-span-5 min-[1380px]:col-span-4'
    : 'min-w-0 xl:col-span-12'

  return (
    <div className="space-y-6">
      {/* 1. HEADER AND QUICK ACTIONS */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 space-y-1">
          <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[30px]">
            Dashboard Overview
          </h1>
          <p className="text-[14px] text-secondary">
            Real-time snapshot of agency projects, client inquiries, and workspace activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ProtectedAction permission={PERMISSIONS.PROJECTS_WRITE}>
            <Link
              to="/admin/projects?new=1"
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[8px] bg-brand px-4 text-[13.5px] font-semibold text-[#0B0F17] transition-colors duration-150 hover:bg-[#38DCF4]"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>Add Project</span>
            </Link>
          </ProtectedAction>

          <ProtectedAction permission={PERMISSIONS.TEAM_WRITE}>
            <Link
              to="/admin/team?new=1"
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[8px] border border-line-strong bg-surface px-3.5 text-[13.5px] font-medium text-foreground transition-colors duration-150 hover:bg-canvas-subtle"
            >
              <span>Add Team Member</span>
            </Link>
          </ProtectedAction>

          <ProtectedAction permission={PERMISSIONS.BLOGS_WRITE}>
            <Link
              to="/admin/blogs?new=1"
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[8px] border border-line-strong bg-surface px-3.5 text-[13.5px] font-medium text-foreground transition-colors duration-150 hover:bg-canvas-subtle"
            >
              <span>Write Blog</span>
            </Link>
          </ProtectedAction>
        </div>
      </div>

      {/* 2. STATISTICS CARDS */}
      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpiCards.map((card) => (
          <PermissionGuard key={card.id} permission={card.permission}>
            <Link
              to={card.to}
              className="group flex min-w-0 flex-col justify-between rounded-[12px] border border-line bg-surface p-5 transition-colors duration-150 hover:border-line-strong hover:bg-canvas-subtle/60 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[14px] font-medium text-secondary">{card.label}</span>
                <span
                  className={`grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line bg-canvas-subtle transition-colors duration-150 group-hover:border-line-strong ${card.iconTone}`}
                >
                  <KpiIcon id={card.id} />
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-3">
                <span
                  className={`text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-[32px] ${
                    card.accentValue ? 'text-accent-text' : 'text-foreground'
                  }`}
                >
                  {card.value}
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-secondary opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <span>View</span>
                  <span aria-hidden="true">→</span>
                </span>
              </div>

              <p className="mt-2.5 text-[13px] text-secondary">{card.support}</p>
            </Link>
          </PermissionGuard>
        ))}
      </section>

      {/* 3. MONTHLY INQUIRIES CHART (65%) + RECENT ACTIVITY (35%) SIDE BY SIDE */}
      {(canReadInquiries || canReadActivity) && (
        <div className={analyticsGridCls}>
          {canReadInquiries && (
            <div className={chartSpanCls}>
              <MonthlyInquiriesChart data={overview.monthlyInquiries} />
            </div>
          )}

          {canReadActivity && (
            <section
              aria-label="Recent activity"
              className={`flex h-full flex-col rounded-[12px] border border-line bg-surface ${activitySpanCls}`}
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground">
                      {isOwnActivity ? 'Your Activity' : 'Recent Activity'}
                    </h2>
                    {isOwnActivity && <ViewOnlyBadge label="Own" />}
                  </div>
                  <p className="mt-0.5 text-[13px] text-secondary">
                    Latest workspace events
                  </p>
                </div>
              </div>

              <div className="flex-1 px-5 py-2 sm:px-6">
                {compactActivities.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-[14px] font-medium text-foreground">No recent activity</p>
                    <p className="mt-1 text-[13px] text-secondary">
                      Updates to projects, team, blogs, and security will appear here.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-line">
                    {compactActivities.map((act) => {
                      const meta = classifyActivity(act)
                      const cleanDetail = formatActivityDetail(act.detail)
                      return (
                        <li key={act.id} className="flex items-start gap-3 py-3">
                          <span
                            className={`mt-0.5 grid h-7 w-7 shrink-0 place-content-center rounded-[7px] border ${meta.tone}`}
                          >
                            <ActivityGlyph kind={meta.kind} />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-foreground">
                                {act.action}
                              </p>
                              <time
                                dateTime={act.createdAt}
                                title={formatAdminDate(act.createdAt)}
                                className="mt-0.5 shrink-0 whitespace-nowrap text-[12px] text-secondary tabular-nums"
                              >
                                {formatRelativeTime(act.createdAt)}
                              </time>
                            </div>
                            {cleanDetail && (
                              <p className="mt-0.5 truncate text-[12.5px] text-secondary" title={cleanDetail}>
                                {cleanDetail}
                              </p>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <div className="border-t border-line px-5 py-3 sm:px-6">
                <button
                  type="button"
                  onClick={() => setActivityDrawerOpen(true)}
                  className="inline-flex h-[38px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-line bg-canvas/55 px-3 text-[13px] font-medium text-foreground transition-colors hover:border-line-strong hover:bg-canvas-subtle"
                >
                  <span>View All Activity</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* 4. RECENT CLIENT INQUIRIES (100% FULL WIDTH — ZERO HORIZONTAL SCROLLBAR) */}
      {canReadInquiries && (
        <section
          aria-label="Recent client inquiries"
          className="min-w-0 overflow-hidden rounded-[12px] border border-line bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground">
                Recent Client Inquiries
              </h2>
              <p className="mt-0.5 text-[13px] text-secondary">
                Latest leads submitted through your website contact forms
              </p>
            </div>
            <Link
              to="/admin/inquiries"
              className="inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-[8px] border border-line bg-canvas/55 px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-accent-text"
            >
              <span>View All Inquiries</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {recentMessages.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <div className="mx-auto grid h-11 w-11 place-content-center rounded-[10px] border border-line bg-canvas-subtle text-secondary">
                <KpiIcon id="inquiries" />
              </div>
              <p className="mt-3 text-[14px] font-medium text-foreground">
                No client inquiries yet
              </p>
              <p className="mx-auto mt-1 max-w-md text-[13px] text-secondary">
                When prospective clients submit a form on your website, their contact details, requested service, and inquiry status will appear here automatically.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Full-Width Data Table (md+) */}
              <div className="hidden md:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-canvas/50 text-[12.5px] font-medium text-secondary">
                      <th className="py-3 pl-4 pr-2.5 font-medium xl:pl-6 xl:pr-4">Client</th>
                      <th className="px-2.5 py-3 font-medium xl:px-4">Service</th>
                      <th className="px-2.5 py-3 font-medium xl:px-4">Status</th>
                      <th className="px-2.5 py-3 font-medium xl:px-4">Received</th>
                      <th className="py-3 pl-2.5 pr-4 text-right font-medium xl:pl-4 xl:pr-6">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-[14px]">
                    {recentMessages.map((item) => (
                      <tr
                        key={item.id}
                        className="transition-colors duration-150 hover:bg-canvas-subtle/50"
                      >
                        <td className="py-3.5 pl-4 pr-2.5 xl:pl-6 xl:pr-4">
                          <div className="flex min-w-0 items-center gap-2.5 xl:gap-3">
                            <span className="hidden h-9 w-9 shrink-0 place-content-center rounded-full border border-line-strong bg-canvas-subtle text-[12px] font-semibold text-foreground xl:grid">
                              {getClientInitials(item.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium leading-snug text-foreground">
                                {item.name}
                              </p>
                              <p
                                title={item.email}
                                className="mt-0.5 max-w-[175px] truncate text-[13px] leading-snug text-secondary xl:max-w-none"
                              >
                                {item.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2.5 py-3.5 xl:px-4">
                          <p className="text-[13.5px] leading-snug text-foreground xl:text-[14px]">
                            {item.service || 'General Inquiry'}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-3.5 xl:px-4">
                          <AdminBadge tone={inquiryBadgeTone(item.status)} dot>
                            {statusLabel(item.status)}
                          </AdminBadge>
                        </td>
                        <td
                          className="whitespace-nowrap px-2.5 py-3.5 text-[13px] text-secondary tabular-nums xl:px-4"
                          title={formatAdminDate(item.createdAt)}
                        >
                          {formatRelativeTime(item.createdAt)}
                        </td>
                        <td className="whitespace-nowrap py-3.5 pl-2.5 pr-4 text-right xl:pl-4 xl:pr-6">
                          <Link
                            to={`/admin/inquiries?id=${encodeURIComponent(item.id)}`}
                            className="inline-flex h-[36px] items-center justify-center rounded-[8px] border border-line bg-canvas/55 px-3 text-[13px] font-medium text-foreground transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-accent-text xl:px-3.5"
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Responsive Cards (< md) */}
              <ul className="divide-y divide-line md:hidden">
                {recentMessages.map((item) => (
                  <li key={item.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-content-center rounded-full border border-line-strong bg-canvas-subtle text-[12px] font-semibold text-foreground">
                          {getClientInitials(item.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium leading-snug text-foreground">
                            {item.name}
                          </p>
                          <p className="mt-0.5 truncate text-[12.5px] leading-snug text-secondary">
                            {item.email}
                          </p>
                        </div>
                      </div>
                      <AdminBadge tone={inquiryBadgeTone(item.status)} dot>
                        {statusLabel(item.status)}
                      </AdminBadge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-foreground">
                          {item.service || 'General Inquiry'}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-secondary">
                          Received {formatRelativeTime(item.createdAt)}
                        </p>
                      </div>
                      <Link
                        to={`/admin/inquiries?id=${encodeURIComponent(item.id)}`}
                        className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-[8px] border border-line bg-canvas/55 px-3.5 text-[13px] font-medium text-foreground hover:bg-canvas-subtle"
                      >
                        View Details
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {/* Full Activity History Slide-Over Drawer */}
      <ActivityHistoryDrawer
        open={activityDrawerOpen}
        onClose={() => setActivityDrawerOpen(false)}
        activities={allActivities}
        isOwnActivity={isOwnActivity}
      />
    </div>
  )
}
