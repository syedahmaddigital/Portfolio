import { ACCOUNT_STATUSES, ROLES } from '../../../config/rbac.js'

export const ROLE_BADGE_STYLES = {
  [ROLES.SUPER_ADMIN]: 'border-brand/40 bg-brand/12 text-accent-text',
  [ROLES.CO_FOUNDER]:
    'border-indigo-400/40 bg-indigo-500/12 text-indigo-300 [html[data-theme="light"]_&]:text-indigo-800',
  [ROLES.TEAM_MEMBER]: 'border-line-strong bg-canvas text-secondary',
}

export function accountStatusStyle(status) {
  switch (status) {
    case ACCOUNT_STATUSES.ACTIVE:
      return {
        pill: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800',
        dot: 'bg-emerald-400',
      }
    case ACCOUNT_STATUSES.PENDING:
      return {
        pill: 'border-amber-400/40 bg-amber-500/10 text-amber-300 [html[data-theme="light"]_&]:text-amber-800',
        dot: 'bg-amber-400',
      }
    case ACCOUNT_STATUSES.SUSPENDED:
      return {
        pill: 'border-orange-400/40 bg-orange-500/10 text-orange-300 [html[data-theme="light"]_&]:text-orange-800',
        dot: 'bg-orange-400',
      }
    default:
      return {
        pill: 'border-rose-400/40 bg-rose-500/10 text-rose-300 [html[data-theme="light"]_&]:text-rose-800',
        dot: 'bg-rose-400',
      }
  }
}

export function invitationStatusBadge(status) {
  switch (status) {
    case 'Accepted':
      return 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    case 'Pending':
      return 'border-sky-400/40 bg-sky-500/12 text-sky-300 [html[data-theme="light"]_&]:text-sky-800'
    case 'Expired':
      return 'border-amber-400/40 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
    case 'Delivery Failed':
      return 'border-rose-400/40 bg-rose-500/12 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
    case 'Revoked':
    default:
      return 'border-line-strong bg-canvas text-secondary'
  }
}

export function deliveryStatusBadge(status) {
  switch (status) {
    case 'Sent':
      return 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    case 'Delivery Failed':
      return 'border-rose-400/40 bg-rose-500/10 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
    case 'Not Configured':
      return 'border-amber-400/40 bg-amber-500/10 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
    case 'Test Mode (Skipped)':
      return 'border-sky-400/35 bg-sky-500/10 text-sky-300 [html[data-theme="light"]_&]:text-sky-800'
    default:
      return 'border-line bg-canvas text-secondary'
  }
}

export function historyStatusBadge(status) {
  switch (status) {
    case 'success':
      return 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    case 'failed':
    case '2fa_failed':
      return 'border-rose-400/35 bg-rose-500/12 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
    default:
      return 'border-amber-400/35 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
  }
}

export function getInitials(name, email) {
  const src = String(name || email || '').trim()
  const parts = src.split(/\s+/).filter(Boolean)
  if (!parts.length) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function formatShortDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}

export function passwordStrength(pwd) {
  if (!pwd) return { label: '', pct: 0, bar: 'bg-line' }
  let score = 0
  if (pwd.length >= 8) score += 1
  if (pwd.length >= 12) score += 1
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1
  if (score <= 1) return { label: 'Weak', pct: 25, bar: 'bg-rose-400' }
  if (score === 2) return { label: 'Fair', pct: 55, bar: 'bg-amber-400' }
  if (score === 3) return { label: 'Strong', pct: 80, bar: 'bg-sky-400' }
  return { label: 'Very Strong', pct: 100, bar: 'bg-emerald-400' }
}
