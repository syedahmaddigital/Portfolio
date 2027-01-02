import { useMemo, useState } from 'react'
import { ROLES, getRoleLabel } from '../../../config/rbac.js'
import { formatAdminDate } from '../adminUtils.js'
import { PERMISSIONS, PermissionGuard, ViewOnlyBadge } from '../permissions/index.js'
import { LockIcon, MonitorIcon } from './SecurityIcons.jsx'
import {
  ROLE_BADGE_STYLES,
  formatShortDate,
  getInitials,
  historyStatusBadge,
} from './securityHelpers.js'

export function LoginHistoryTab({ loginHistory = [], isOwnAuditScope }) {
  const [filter, setFilter] = useState('all')

  const filtered = useMemo(() => {
    if (filter === 'success') return loginHistory.filter((h) => h.status === 'success')
    if (filter === 'failed') {
      return loginHistory.filter((h) => h.status === 'failed' || h.status === '2fa_failed')
    }
    return loginHistory
  }, [loginHistory, filter])

  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/35 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[16.5px] font-bold text-foreground">
              {isOwnAuditScope ? 'Your Sign-In History' : 'Sign-In Audit Log'}
            </h3>
            <ViewOnlyBadge />
          </div>
          <p className="mt-0.5 text-[12.5px] text-secondary">
            {isOwnAuditScope
              ? 'Shows sign-in events recorded for your own account.'
              : 'Tracks successful logins, failed attempts, 2FA verification failures, and password resets across accounts.'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-[9px] border border-line bg-canvas p-1 text-[12px] font-semibold">
          {[
            { id: 'all', label: 'All' },
            { id: 'success', label: 'Success' },
            { id: 'failed', label: 'Failed' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-[7px] px-2.5 py-1 transition-colors ${
                filter === opt.id ? 'bg-brand text-navy' : 'text-secondary hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {!filtered.length ? (
        <p className="p-8 text-center text-[14px] text-secondary">No matching login events found.</p>
      ) : (
        <>
          {/* Compact Mobile Cards */}
          <div className="divide-y divide-line md:hidden">
            {filtered.map((item) => (
              <div key={`m-${item.id}`} className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase ${historyStatusBadge(item.status)}`}>
                    {item.status.replace('_', ' ')}
                  </span>
                  <span className="text-[11.5px] text-secondary tabular-nums">
                    {formatShortDate(item.createdAt)}
                  </span>
                </div>
                <p className="truncate text-[13.5px] font-semibold text-foreground">{item.email}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-secondary">
                  <span>{item.deviceLabel}</span>
                  {!isOwnAuditScope && item.ip && (
                    <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px]">
                      {item.ip}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-canvas/55 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                <tr>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Device / Browser</th>
                  {!isOwnAuditScope && <th className="px-4 py-3">IP Address</th>}
                  <th className="px-5 py-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-canvas/40">
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${historyStatusBadge(item.status)}`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-foreground">{item.email}</td>
                    <td className="px-4 py-3.5 text-secondary">{item.deviceLabel}</td>
                    {!isOwnAuditScope && (
                      <td className="px-4 py-3.5">
                        <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-[11.5px] text-secondary">
                          {item.ip || '—'}
                        </span>
                      </td>
                    )}
                    <td className="px-5 py-3.5 text-right text-[12px] text-secondary tabular-nums">
                      {formatAdminDate(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

export function ActiveSessionsTab({
  currentAdmin,
  admins = [],
  logoutBusy,
  onLogoutAll,
  onRevokeUserSessions,
}) {
  const [revokingId, setRevokingId] = useState('')

  const handleRevoke = async (user) => {
    setRevokingId(user.id)
    try {
      await onRevokeUserSessions(user)
    } finally {
      setRevokingId('')
    }
  }

  const otherUsers = admins.filter(
    (u) => u.id !== currentAdmin?.id && !u.isProtectedSuperAdmin && u.role !== ROLES.SUPER_ADMIN,
  )

  return (
    <div className="space-y-6">
      {/* Own Session Management (All 3 Roles) */}
      <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas text-accent-text">
              <MonitorIcon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-[17px] font-bold text-foreground">
                Your Active Sessions
              </h3>
              <p className="mt-0.5 text-[13px] text-secondary">
                Instantly revoke dashboard sessions signed into your account across other browsers or phones.
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-[11.5px] font-semibold text-emerald-300 [html[data-theme='light']_&]:text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>Current Session Active · v{currentAdmin?.sessionVersion ?? 0}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[10px] border border-line bg-canvas/55 px-3.5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Signed-In Account</p>
            <p className="mt-1 truncate text-[13.5px] font-semibold text-foreground">{currentAdmin?.email}</p>
          </div>
          <div className="rounded-[10px] border border-line bg-canvas/55 px-3.5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Last Sign-In</p>
            <p className="mt-1 text-[13px] font-semibold text-foreground tabular-nums">
              {currentAdmin?.lastLoginAt ? formatAdminDate(currentAdmin.lastLoginAt) : 'Current session'}
            </p>
          </div>
          <div className="rounded-[10px] border border-line bg-canvas/55 px-3.5 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Session Security</p>
            <p className="mt-1 text-[13px] font-semibold text-foreground">
              {currentAdmin?.twoFactorEnabled ? 'Protected with 2FA' : 'Password Authenticated'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            disabled={logoutBusy}
            onClick={() => onLogoutAll(true)}
            className="min-h-[40px] rounded-[9px] border border-line-strong bg-canvas px-4 text-[13px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text disabled:opacity-55"
          >
            Sign Out Other Devices
          </button>
          <button
            type="button"
            disabled={logoutBusy}
            onClick={() => onLogoutAll(false)}
            className="min-h-[40px] rounded-[9px] border border-rose-400/40 px-4 text-[13px] font-semibold text-rose-400 transition-colors hover:bg-rose-500/10 disabled:opacity-55 [html[data-theme='light']_&]:text-rose-700"
          >
            Logout All Devices
          </button>
        </div>
      </div>

      {/* SUPER_ADMIN ONLY: Team Session Revocation */}
      <PermissionGuard permission={PERMISSIONS.USERS_REVOKE_SESSIONS}>
        <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
          <div className="border-b border-line bg-canvas/35 px-5 py-4">
            <h3 className="font-display text-[16.5px] font-bold text-foreground">
              Team Session Controls
            </h3>
            <p className="mt-0.5 text-[12.5px] text-secondary">
              Force-logout any Co-Founder or Team Member across all browsers immediately. Super Admin sessions remain protected.
            </p>
          </div>

          {otherUsers.length === 0 ? (
            <p className="p-6 text-center text-[13.5px] text-secondary">
              No other dashboard accounts exist yet.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {otherUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-content-center rounded-[9px] border border-brand/30 bg-brand/10 font-display text-[12px] font-extrabold text-accent-text">
                      {getInitials(u.fullName, u.email)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold text-[13.5px] text-foreground">{u.fullName}</p>
                        <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${ROLE_BADGE_STYLES[u.role] || ''}`}>
                          {getRoleLabel(u.role)}
                        </span>
                      </div>
                      <p className="truncate text-[12px] text-secondary">
                        {u.email} · Session v{u.sessionVersion ?? 0} · Last login:{' '}
                        {u.lastLoginAt ? formatShortDate(u.lastLoginAt) : 'Never'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={revokingId === u.id}
                    onClick={() => handleRevoke(u)}
                    className="inline-flex h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-line-strong bg-canvas px-3.5 text-[12px] font-semibold text-foreground hover:border-amber-400/60 hover:text-amber-300 disabled:opacity-50"
                  >
                    <LockIcon className="h-3.5 w-3.5" />
                    <span>{revokingId === u.id ? 'Revoking...' : 'Revoke Sessions'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </PermissionGuard>
    </div>
  )
}

export function ActivityLogsTab({ activityLogs = [], isOwnAuditScope }) {
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')

  const categories = useMemo(() => {
    const set = new Set(activityLogs.map((a) => a.category || 'general'))
    return ['all', ...Array.from(set)]
  }, [activityLogs])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return activityLogs.filter((log) => {
      if (categoryFilter !== 'all' && (log.category || 'general') !== categoryFilter) return false
      if (
        q &&
        !(log.action || '').toLowerCase().includes(q) &&
        !(log.detail || '').toLowerCase().includes(q) &&
        !(log.actor || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [activityLogs, categoryFilter, search])

  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/35 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[16.5px] font-bold text-foreground">
              {isOwnAuditScope ? 'Your Activity Logs' : 'Workspace Activity Logs'}
            </h3>
            <ViewOnlyBadge />
          </div>
          <p className="mt-0.5 text-[12.5px] text-secondary">
            {isOwnAuditScope
              ? 'Recent dashboard actions recorded under your own account.'
              : 'Audit trail of content updates, settings changes, invitations, and security actions.'}
          </p>
        </div>

        <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11.5px] font-semibold text-secondary tabular-nums">
          {filtered.length} events
        </span>
      </div>

      <div className="flex flex-col justify-between gap-2.5 border-b border-line bg-canvas/20 px-5 py-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-[7px] px-2.5 py-1 text-[12px] font-semibold capitalize transition-colors ${
                categoryFilter === cat
                  ? 'bg-brand text-navy'
                  : 'border border-line bg-canvas text-secondary hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search actions or actor..."
          aria-label="Search activity logs"
          className="h-[36px] w-full rounded-[8px] border border-line-strong bg-canvas px-3 text-[13px] text-foreground outline-none placeholder:text-secondary/70 focus:border-brand sm:w-60"
        />
      </div>

      {!filtered.length ? (
        <p className="p-8 text-center text-[14px] text-secondary">No activity events match your filter.</p>
      ) : (
        <div className="divide-y divide-line">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-line bg-canvas px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-accent-text">
                    {log.category}
                  </span>
                  <p className="font-semibold text-[13.5px] text-foreground">{log.action}</p>
                </div>
                {log.detail && (
                  <p className="mt-0.5 truncate text-[12.5px] text-secondary">{log.detail}</p>
                )}
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="text-[12px] font-medium text-foreground">{log.actor}</p>
                <p className="text-[11.5px] text-secondary tabular-nums">
                  {formatAdminDate(log.createdAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
