import { useMemo, useState } from 'react'
import { getRoleLabel } from '../../../config/rbac.js'
import { PERMISSIONS, ProtectedAction, usePermissions } from '../permissions/index.js'
import { ConfirmDialog } from '../projects/ProjectModals.jsx'
import {
  ROLE_BADGE_STYLES,
  deliveryStatusBadge,
  formatShortDate,
  invitationStatusBadge,
} from './securityHelpers.js'

const STATUS_FILTERS = ['All', 'Pending', 'Accepted', 'Expired', 'Revoked', 'Delivery Failed']

export default function InvitationsTab({
  invitations = [],
  lastGeneratedLink,
  onClearGeneratedLink,
  onOpenInvite,
  onResend,
  onRevoke,
}) {
  const { can } = usePermissions()
  const canManageInvitations = can(PERMISSIONS.INVITATIONS_MANAGE)

  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState('')
  const [revokeTarget, setRevokeTarget] = useState(null)
  const [revoking, setRevoking] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invitations.filter((inv) => {
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false
      if (
        q &&
        !(inv.fullName || '').toLowerCase().includes(q) &&
        !(inv.email || '').toLowerCase().includes(q) &&
        !(inv.invitedByName || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [invitations, statusFilter, search])

  const counts = useMemo(() => {
    const map = { Pending: 0, Accepted: 0, Expired: 0, Revoked: 0, 'Delivery Failed': 0 }
    invitations.forEach((inv) => {
      if (map[inv.status] !== undefined) map[inv.status] += 1
    })
    return map
  }, [invitations])

  const handleResend = async (inv) => {
    setBusyId(inv.id)
    try {
      await onResend(inv.id)
    } finally {
      setBusyId('')
    }
  }

  const handleConfirmRevoke = async () => {
    if (!revokeTarget || revoking) return
    setRevoking(true)
    try {
      const ok = await onRevoke(revokeTarget.id)
      if (ok) setRevokeTarget(null)
    } finally {
      setRevoking(false)
    }
  }

  const handleCopyInviteLink = async () => {
    if (!lastGeneratedLink?.url) return
    try {
      await navigator.clipboard.writeText(lastGeneratedLink.url)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1800)
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="space-y-5">
      {/* One-time Manual Setup Link Banner (shown when SMTP/Resend isn't configured) */}
      {lastGeneratedLink?.url && (
        <div className="space-y-2.5 rounded-[14px] border border-amber-400/40 bg-amber-500/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[13.5px] font-bold text-amber-300 [html[data-theme='light']_&]:text-amber-900">
                Email delivery is not configured on the server — Share this secure setup link directly
              </p>
              <p className="mt-0.5 text-[12px] text-secondary">
                For <strong>{lastGeneratedLink.email}</strong>. This one-time setup link expires in 24 hours and is shown once for security.
              </p>
            </div>
            <button
              type="button"
              onClick={onClearGeneratedLink}
              className="text-[12px] font-semibold text-secondary hover:text-foreground"
            >
              Dismiss
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-[9px] border border-line-strong bg-canvas px-3 py-2">
            <code className="min-w-0 flex-1 break-all text-[12px] text-accent-text">
              {lastGeneratedLink.url}
            </code>
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="shrink-0 rounded-[7px] bg-brand px-3 py-1.5 text-[12px] font-semibold text-navy"
            >
              {copiedLink ? 'Copied!' : 'Copy Setup Link'}
            </button>
          </div>
        </div>
      )}

      {/* Compact Invitation Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {['Pending', 'Accepted', 'Expired', 'Delivery Failed', 'Revoked'].map((st) => (
          <div key={st} className="rounded-[12px] border border-line bg-surface px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">{st}</p>
            <p className="mt-1 font-display text-xl font-extrabold text-foreground tabular-nums">
              {counts[st] || 0}
            </p>
          </div>
        ))}
      </div>

      {/* Invitations Directory */}
      <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
        <div className="flex flex-col justify-between gap-3.5 border-b border-line bg-canvas/35 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-[16.5px] font-bold text-foreground">
                Dashboard Invitations
              </h3>
              <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-secondary tabular-nums">
                {invitations.length}
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px] text-secondary">
              Track sent dashboard invitations, expiration windows, email delivery status, and resend or revoke access.
            </p>
          </div>

          <ProtectedAction permission={PERMISSIONS.USERS_INVITE}>
            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
            >
              + Send Invitation
            </button>
          </ProtectedAction>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col justify-between gap-3 border-b border-line bg-canvas/20 px-5 py-3 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-[7px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-brand text-navy'
                    : 'border border-line bg-canvas text-secondary hover:text-foreground'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipient or email..."
            aria-label="Search invitations"
            className="h-[36px] w-full rounded-[8px] border border-line-strong bg-canvas px-3 text-[13px] text-foreground outline-none placeholder:text-secondary/70 focus:border-brand lg:w-64"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13.5px] text-secondary">
            {invitations.length === 0
              ? 'No invitations sent yet. Click "+ Send Invitation" to invite a Co-Founder or Team Member.'
              : 'No invitations match your current filter.'}
          </div>
        ) : (
          <>
            {/* Compact Mobile Cards */}
            <div className="divide-y divide-line lg:hidden">
              {filtered.map((inv) => {
                const canResend =
                  canManageInvitations &&
                  ['Pending', 'Expired', 'Delivery Failed'].includes(inv.status)
                const canRevoke =
                  canManageInvitations &&
                  ['Pending', 'Expired', 'Delivery Failed'].includes(inv.status)

                return (
                  <div key={`m-${inv.id}`} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14px] font-bold text-foreground">
                          {inv.fullName}
                        </p>
                        <p className="truncate text-[12px] text-secondary">{inv.email}</p>
                        {inv.jobTitle && (
                          <p className="truncate text-[11.5px] text-secondary/80">{inv.jobTitle}</p>
                        )}
                      </div>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${ROLE_BADGE_STYLES[inv.role] || ''}`}>
                        {getRoleLabel(inv.role)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${invitationStatusBadge(inv.status)}`}>
                        {inv.status}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${deliveryStatusBadge(inv.deliveryStatus)}`}>
                        Email: {inv.deliveryStatus}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11.5px] text-secondary">
                      <span>Invited by: {inv.invitedByName}</span>
                      <span>Sent: {formatShortDate(inv.invitedAt)}</span>
                      <span>Expires: {formatShortDate(inv.expiresAt)}</span>
                    </div>

                    {(canResend || canRevoke) && (
                      <div className="flex items-center gap-2 border-t border-line pt-2.5">
                        {canResend && (
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() => handleResend(inv)}
                            className="h-[34px] flex-1 rounded-[8px] border border-line-strong bg-canvas px-3 text-[12px] font-semibold text-accent-text hover:border-brand disabled:opacity-50"
                          >
                            {busyId === inv.id ? 'Resending...' : 'Resend'}
                          </button>
                        )}
                        {canRevoke && (
                          <button
                            type="button"
                            onClick={() => setRevokeTarget(inv)}
                            className="h-[34px] flex-1 rounded-[8px] border border-rose-400/35 px-3 text-[12px] font-semibold text-rose-400 [html[data-theme='light']_&]:text-rose-700"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-line bg-canvas/55 text-[11px] font-semibold uppercase tracking-[0.09em] text-secondary">
                  <tr>
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">Invited By</th>
                    <th className="px-3 py-3">Invited</th>
                    <th className="px-3 py-3">Expires</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Email Delivery</th>
                    {canManageInvitations && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((inv) => {
                    const actionable =
                      canManageInvitations &&
                      ['Pending', 'Expired', 'Delivery Failed'].includes(inv.status)

                    return (
                      <tr key={inv.id} className="transition-colors hover:bg-canvas/40">
                        <td className="px-4 py-3.5">
                          <p className="font-display text-[13.5px] font-bold text-foreground">
                            {inv.fullName}
                          </p>
                          <p className="text-[12px] text-secondary">{inv.email}</p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${ROLE_BADGE_STYLES[inv.role] || ''}`}>
                            {getRoleLabel(inv.role)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-[12.5px] text-secondary">
                          {inv.invitedByName}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-[12px] text-secondary tabular-nums">
                          {formatShortDate(inv.invitedAt)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-[12px] text-secondary tabular-nums">
                          {formatShortDate(inv.expiresAt)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${invitationStatusBadge(inv.status)}`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-3 py-3.5" title={inv.deliveryNote || ''}>
                          <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${deliveryStatusBadge(inv.deliveryStatus)}`}>
                            {inv.deliveryStatus}
                          </span>
                        </td>
                        {canManageInvitations && (
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            {actionable ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={busyId === inv.id}
                                  onClick={() => handleResend(inv)}
                                  className="h-[30px] rounded-[7px] border border-line-strong bg-canvas px-2.5 text-[12px] font-semibold text-accent-text hover:border-brand disabled:opacity-50"
                                >
                                  {busyId === inv.id ? 'Sending...' : 'Resend'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRevokeTarget(inv)}
                                  className="h-[30px] rounded-[7px] border border-rose-400/35 px-2.5 text-[12px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
                                >
                                  Revoke
                                </button>
                              </div>
                            ) : (
                              <span className="text-[12px] text-secondary">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke Invitation?"
        description={
          revokeTarget
            ? `Revoke the pending dashboard invitation for "${revokeTarget.fullName}" (${revokeTarget.email})? The setup link will stop working immediately.`
            : ''
        }
        confirmLabel="Revoke Invitation"
        tone="danger"
        busy={revoking}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setRevokeTarget(null)}
      />
    </div>
  )
}
