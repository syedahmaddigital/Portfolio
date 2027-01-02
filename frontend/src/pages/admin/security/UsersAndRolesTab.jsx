import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ACCOUNT_STATUSES,
  ACCOUNT_STATUS_LIST,
  ROLES,
  ROLE_LIST,
  ROLE_METADATA,
  getRoleLabel,
} from '../../../config/rbac.js'
import { adminInputCls, formatAdminDate } from '../adminUtils.js'
import {
  PERMISSIONS,
  ProtectedAction,
  ViewOnlyBadge,
  usePermissions,
} from '../permissions/index.js'
import { ConfirmDialog } from '../projects/ProjectModals.jsx'
import { useModalLock } from '../useModalLock.js'
import { CheckIcon, LockIcon } from './SecurityIcons.jsx'
import {
  ROLE_BADGE_STYLES,
  accountStatusStyle,
  formatShortDate,
  getInitials,
} from './securityHelpers.js'

function UserRowActionMenu({
  user,
  busy,
  onEdit,
  onToggleRole,
  onToggleSuspend,
  onResendInvite,
  onRevokeInvite,
  onSendReset,
  onRevokeSessions,
  onRemove,
}) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, ready: false })
  const btnRef = useRef(null)
  const menuRef = useRef(null)

  const updatePos = useCallback(() => {
    if (!btnRef.current) return
    const rect = btnRef.current.getBoundingClientRect()
    const menuW = menuRef.current ? menuRef.current.offsetWidth : 232
    const menuH = menuRef.current ? menuRef.current.offsetHeight : 300
    const pad = 12
    let left = rect.right - menuW
    if (left < pad) left = pad
    if (left + menuW > window.innerWidth - pad) left = Math.max(pad, window.innerWidth - menuW - pad)
    const spaceBelow = window.innerHeight - rect.bottom - pad
    const top =
      spaceBelow >= menuH + 6
        ? rect.bottom + 6
        : Math.max(pad, rect.top - menuH - 6)
    setCoords({ top, left, ready: true })
  }, [])

  useLayoutEffect(() => {
    if (!open) return undefined
    updatePos()
    const raf = window.requestAnimationFrame(updatePos)
    return () => window.cancelAnimationFrame(raf)
  }, [open, updatePos])

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!btnRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btnRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', updatePos)
    window.addEventListener('scroll', updatePos, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', updatePos)
      window.removeEventListener('scroll', updatePos, true)
    }
  }, [open, updatePos])

  const run = (fn) => {
    setOpen(false)
    fn?.()
  }

  const isSuspendedOrDisabled =
    user.accountStatus === ACCOUNT_STATUSES.SUSPENDED ||
    user.accountStatus === ACCOUNT_STATUSES.DISABLED
  const inv = user.latestInvitation
  const canManagePendingInvite =
    inv && ['Pending', 'Expired', 'Delivery Failed'].includes(inv.status)
  const nextRoleLabel = user.role === ROLES.CO_FOUNDER ? 'Team Member' : 'Co-Founder'

  const itemCls =
    'flex w-full items-center justify-between gap-2 rounded-[7px] px-2.5 py-2 text-left text-[12.5px] font-medium text-foreground transition-colors hover:bg-surface'

  return (
    <div className="relative inline-block text-left">
      <button
        ref={btnRef}
        type="button"
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Manage ${user.fullName}`}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-[32px] items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-semibold transition-colors disabled:opacity-45 ${
          open
            ? 'border-brand bg-brand/12 text-accent-text'
            : 'border-line-strong bg-canvas text-foreground hover:border-brand hover:text-accent-text'
        }`}
      >
        <span>Actions</span>
        <span aria-hidden="true" className="text-[10px]">▾</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Actions for ${user.fullName}`}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              opacity: coords.ready ? 1 : 0,
            }}
            className="z-[150] w-[232px] rounded-[12px] border border-line-strong bg-[#0B1424] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.58)] [html[data-theme='light']_&]:bg-white [html[data-theme='light']_&]:shadow-[0_18px_42px_rgba(16,24,40,0.16)]"
          >
            <button type="button" role="menuitem" onClick={() => run(onEdit)} className={itemCls}>
              <span>Edit User</span>
            </button>
            <button type="button" role="menuitem" onClick={() => run(onToggleRole)} className={itemCls}>
              <span>Change Role → {nextRoleLabel}</span>
            </button>
            <button type="button" role="menuitem" onClick={() => run(onToggleSuspend)} className={itemCls}>
              <span className={isSuspendedOrDisabled ? 'text-emerald-400 [html[data-theme="light"]_&]:text-emerald-700' : 'text-amber-300 [html[data-theme="light"]_&]:text-amber-700'}>
                {isSuspendedOrDisabled ? 'Reactivate Account' : 'Suspend Account'}
              </span>
            </button>

            {canManagePendingInvite && (
              <>
                <div className="my-1 border-t border-line" role="separator" />
                <button type="button" role="menuitem" onClick={() => run(onResendInvite)} className={itemCls}>
                  <span className="text-accent-text">Resend Invitation</span>
                </button>
                <button type="button" role="menuitem" onClick={() => run(onRevokeInvite)} className={itemCls}>
                  <span className="text-amber-300 [html[data-theme='light']_&]:text-amber-700">
                    Revoke Invitation
                  </span>
                </button>
              </>
            )}

            <div className="my-1 border-t border-line" role="separator" />
            <button type="button" role="menuitem" onClick={() => run(onSendReset)} className={itemCls}>
              <span>Send Password Reset Link</span>
            </button>
            <button type="button" role="menuitem" onClick={() => run(onRevokeSessions)} className={itemCls}>
              <span>Revoke Sessions</span>
            </button>

            <div className="my-1 border-t border-line" role="separator" />
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onRemove)}
              className="flex w-full items-center rounded-[7px] px-2.5 py-2 text-left text-[12.5px] font-semibold text-rose-400 transition-colors hover:bg-rose-500/12 [html[data-theme='light']_&]:text-rose-700"
            >
              Remove Account
            </button>
          </div>,
          document.body,
        )}
    </div>
  )
}

export function InviteUserModal({ open, busy, onSubmit, onClose }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    jobTitle: '',
    role: ROLES.TEAM_MEMBER,
    welcomeMessage: '',
  })

  useModalLock(open, onClose)

  if (!open || typeof document === 'undefined') return null

  const selectedMeta = ROLE_METADATA[form.role] || ROLE_METADATA[ROLES.TEAM_MEMBER]

  const handleSubmit = async (e) => {
    e.preventDefault()
    const ok = await onSubmit(form)
    if (ok) {
      setForm({
        fullName: '',
        email: '',
        jobTitle: '',
        role: ROLES.TEAM_MEMBER,
        welcomeMessage: '',
      })
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/82 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_32px_90px_rgba(0,0,0,0.6)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h3 id="invite-modal-title" className="font-display text-[17.5px] font-bold text-foreground">
              Invite Dashboard User
            </h3>
            <p className="mt-0.5 text-[12.5px] text-secondary">
              Send a secure passwordless invitation link. The recipient will set their own password upon accepting.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite modal"
            className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <div data-lenis-prevent className="admin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inv-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                Full Name *
              </label>
              <input
                id="inv-name"
                type="text"
                required
                minLength={2}
                autoFocus
                placeholder="e.g. Ali Raza"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="inv-email" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                Email Address *
              </label>
              <input
                id="inv-email"
                type="email"
                required
                placeholder="name@syedahmad.site"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={adminInputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="inv-job" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                Job Title <span className="text-secondary">(Optional)</span>
              </label>
              <input
                id="inv-job"
                type="text"
                maxLength={80}
                placeholder="e.g. UI/UX Designer, Developer"
                value={form.jobTitle}
                onChange={(e) => setForm((f) => ({ ...f, jobTitle: e.target.value }))}
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="inv-role" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                Assign Role *
              </label>
              <select
                id="inv-role"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className={adminInputCls}
              >
                <option value={ROLES.CO_FOUNDER}>Co-Founder</option>
                <option value={ROLES.TEAM_MEMBER}>Team Member</option>
              </select>
            </div>
          </div>

          {/* Selected Role Permissions Summary */}
          <div className="rounded-[12px] border border-brand/30 bg-brand/6 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-[13.5px] font-bold text-foreground">
                {selectedMeta.label} Permissions Summary
              </p>
              <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${ROLE_BADGE_STYLES[form.role]}`}>
                {selectedMeta.badge}
              </span>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-secondary">{selectedMeta.summary}</p>
            <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {selectedMeta.capabilities.map((cap) => (
                <li key={cap} className="flex items-start gap-1.5 text-[12px] text-foreground/90">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <label htmlFor="inv-msg" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
              Welcome Message <span className="text-secondary">(Optional)</span>
            </label>
            <textarea
              id="inv-msg"
              rows={3}
              maxLength={600}
              placeholder="Optional personal note included in the invitation email..."
              value={form.welcomeMessage}
              onChange={(e) => setForm((f) => ({ ...f, welcomeMessage: e.target.value }))}
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[13.5px] text-foreground outline-none focus:border-brand"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-line bg-canvas/40 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13px] font-medium text-secondary hover:text-foreground"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
          >
            {busy ? 'Sending...' : 'Send Invitation'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}

export default function UsersAndRolesTab({
  currentAdmin,
  admins = [],
  directoryScope,
  onOpenInvite,
  onUpdateUser,
  onUpdateTeamMemberProfile,
  onResendInvitation,
  onRevokeInvitation,
  onSendPasswordReset,
  onRevokeUserSessions,
  onDeleteUser,
}) {
  const { can, isSuperAdmin } = usePermissions()
  const canManageUsers = can(PERMISSIONS.USERS_INVITE)
  const canEditTeamMemberProfile = can(PERMISSIONS.USERS_EDIT_TEAM_MEMBER_PROFILE)
  const isLimitedDirectory = directoryScope === 'limited'

  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('all')
  const [rowBusyId, setRowBusyId] = useState('')
  const [editTarget, setEditTarget] = useState(null)
  const [editForm, setEditForm] = useState({
    fullName: '',
    jobTitle: '',
    profileImage: '',
    role: ROLES.TEAM_MEMBER,
    accountStatus: ACCOUNT_STATUSES.ACTIVE,
  })
  const [editBusy, setEditBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useModalLock(Boolean(editTarget), () => setEditTarget(null))

  const filteredAdmins = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    return admins.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false
      if (
        q &&
        !(u.fullName || '').toLowerCase().includes(q) &&
        !(u.email || '').toLowerCase().includes(q) &&
        !(u.jobTitle || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [admins, userSearch, userRoleFilter])

  const roleCounts = useMemo(() => {
    const map = {
      [ROLES.SUPER_ADMIN]: 0,
      [ROLES.CO_FOUNDER]: 0,
      [ROLES.TEAM_MEMBER]: 0,
    }
    admins.forEach((u) => {
      if (map[u.role] !== undefined) map[u.role] += 1
    })
    return map
  }, [admins])

  const showActionsColumn =
    !isLimitedDirectory &&
    (canManageUsers ||
      (canEditTeamMemberProfile && filteredAdmins.some((u) => u.role === ROLES.TEAM_MEMBER)))

  const openEditModal = (u) => {
    setEditTarget(u)
    setEditForm({
      fullName: u.fullName || '',
      jobTitle: u.jobTitle || '',
      profileImage: u.profileImage || '',
      role: u.role || ROLES.TEAM_MEMBER,
      accountStatus: u.accountStatus || ACCOUNT_STATUSES.ACTIVE,
    })
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editTarget || editBusy) return
    setEditBusy(true)
    try {
      const ok = canManageUsers
        ? await onUpdateUser(editTarget.id, {
            fullName: editForm.fullName.trim(),
            jobTitle: editForm.jobTitle.trim(),
            profileImage: editForm.profileImage.trim(),
            role: editForm.role,
            accountStatus: editForm.accountStatus,
          })
        : await onUpdateTeamMemberProfile(editTarget.id, {
            fullName: editForm.fullName.trim(),
            profileImage: editForm.profileImage.trim(),
          })
      if (ok) setEditTarget(null)
    } finally {
      setEditBusy(false)
    }
  }

  const runRowAction = async (userId, fn) => {
    setRowBusyId(userId)
    try {
      await fn()
    } finally {
      setRowBusyId('')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      const ok = await onDeleteUser(deleteTarget)
      if (ok) setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Three Fixed Authorization Role Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {ROLE_LIST.map((roleKey) => {
          const card = ROLE_METADATA[roleKey]
          const count = roleCounts[roleKey] || 0
          return (
            <div
              key={roleKey}
              className="flex flex-col justify-between rounded-[14px] border border-line bg-surface p-4 sm:p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-[15.5px] font-bold text-foreground">
                    {card.label}
                  </h3>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${ROLE_BADGE_STYLES[roleKey]}`}>
                    {card.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-secondary">{card.summary}</p>
                <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
                  {card.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-1.5 text-[12px] text-foreground/90">
                      <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-3.5 border-t border-line pt-2.5 text-[11.5px] font-semibold text-secondary tabular-nums">
                {count} {count === 1 ? 'assigned account' : 'assigned accounts'}
              </p>
            </div>
          )
        })}
      </div>

      {/* Users & Roles Directory */}
      <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
        <div className="flex flex-col justify-between gap-3.5 border-b border-line bg-canvas/35 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-[16.5px] font-bold text-foreground">
                {isLimitedDirectory ? 'Dashboard Team Directory' : 'Users & Roles'}
              </h3>
              <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-secondary tabular-nums">
                {admins.length}
              </span>
              {!canManageUsers && (
                <ViewOnlyBadge label={isLimitedDirectory ? 'View Only' : 'Limited Edit'} />
              )}
            </div>
            <p className="mt-0.5 text-[12.5px] text-secondary">
              {isLimitedDirectory
                ? 'Limited team view. Private emails, login timestamps, and administrative controls are restricted.'
                : isSuperAdmin
                  ? 'Manage dashboard users, authorization roles, suspensions, invitations, sessions, and password resets.'
                  : 'View assigned dashboard roles and update basic Team Member profile details only.'}
            </p>
          </div>

          <ProtectedAction permission={PERMISSIONS.USERS_INVITE}>
            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
            >
              <span>+ Invite User</span>
            </button>
          </ProtectedAction>
        </div>

        {/* Search & Role Filter */}
        <div className="grid grid-cols-1 gap-2.5 border-b border-line bg-canvas/20 px-5 py-3 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={
                isLimitedDirectory
                  ? 'Search team members by name...'
                  : 'Search by name, email, or job title...'
              }
              aria-label="Search dashboard users"
              className="h-[38px] w-full rounded-[9px] border border-line-strong bg-canvas px-3.5 text-[13.5px] text-foreground outline-none placeholder:text-secondary/70 focus:border-brand"
            />
          </div>
          <div className="sm:col-span-4">
            <select
              aria-label="Filter users by role"
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="h-[38px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13px] font-medium text-foreground outline-none focus:border-brand"
            >
              <option value="all">All Roles ({admins.length})</option>
              <option value={ROLES.SUPER_ADMIN}>Super Admin ({roleCounts[ROLES.SUPER_ADMIN]})</option>
              <option value={ROLES.CO_FOUNDER}>Co-Founder ({roleCounts[ROLES.CO_FOUNDER]})</option>
              <option value={ROLES.TEAM_MEMBER}>Team Member ({roleCounts[ROLES.TEAM_MEMBER]})</option>
            </select>
          </div>
        </div>

        {filteredAdmins.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13.5px] text-secondary">
            No dashboard users match your search or role filter.
          </div>
        ) : (
          <>
            {/* Compact Mobile & Tablet Cards */}
            <div className="divide-y divide-line lg:hidden">
              {filteredAdmins.map((u) => {
                const isSelf = u.id === currentAdmin?.id
                const isProtectedOwner = Boolean(
                  u.isProtectedSuperAdmin || u.role === ROLES.SUPER_ADMIN,
                )
                const stStyle = accountStatusStyle(u.accountStatus)
                const isBusy = rowBusyId === u.id
                const canCoFounderEdit =
                  !isLimitedDirectory &&
                  !canManageUsers &&
                  canEditTeamMemberProfile &&
                  u.role === ROLES.TEAM_MEMBER

                return (
                  <div key={`m-${u.id}`} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {u.profileImage ? (
                          <img
                            src={u.profileImage}
                            alt={u.fullName}
                            className="h-10 w-10 shrink-0 rounded-[9px] border border-line object-cover"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="grid h-10 w-10 shrink-0 place-content-center rounded-[9px] border border-brand/30 bg-brand/10 font-display text-[12px] font-extrabold text-accent-text"
                          >
                            {getInitials(u.fullName, u.email)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate font-display text-[14px] font-bold text-foreground">
                              {u.fullName}
                            </p>
                            {isSelf && (
                              <span className="rounded bg-brand/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-text">
                                You
                              </span>
                            )}
                          </div>
                          {u.jobTitle && (
                            <p className="truncate text-[11.5px] text-secondary">{u.jobTitle}</p>
                          )}
                          {!isLimitedDirectory && u.email && (
                            <p className="truncate text-[12px] text-secondary">{u.email}</p>
                          )}
                        </div>
                      </div>

                      {!isLimitedDirectory && !isProtectedOwner && canManageUsers && (
                        <UserRowActionMenu
                          user={u}
                          busy={isBusy}
                          onEdit={() => openEditModal(u)}
                          onToggleRole={() =>
                            runRowAction(u.id, () =>
                              onUpdateUser(u.id, {
                                role:
                                  u.role === ROLES.CO_FOUNDER
                                    ? ROLES.TEAM_MEMBER
                                    : ROLES.CO_FOUNDER,
                              }),
                            )
                          }
                          onToggleSuspend={() =>
                            runRowAction(u.id, () =>
                              onUpdateUser(u.id, {
                                accountStatus:
                                  u.accountStatus === ACCOUNT_STATUSES.SUSPENDED ||
                                  u.accountStatus === ACCOUNT_STATUSES.DISABLED
                                    ? ACCOUNT_STATUSES.ACTIVE
                                    : ACCOUNT_STATUSES.SUSPENDED,
                              }),
                            )
                          }
                          onResendInvite={() =>
                            runRowAction(u.id, () => onResendInvitation(u.latestInvitation.id))
                          }
                          onRevokeInvite={() =>
                            runRowAction(u.id, () => onRevokeInvitation(u.latestInvitation.id))
                          }
                          onSendReset={() => runRowAction(u.id, () => onSendPasswordReset(u))}
                          onRevokeSessions={() => runRowAction(u.id, () => onRevokeUserSessions(u))}
                          onRemove={() => setDeleteTarget(u)}
                        />
                      )}
                      {canCoFounderEdit && (
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="h-[32px] shrink-0 rounded-[8px] border border-line-strong bg-canvas px-2.5 text-[12px] font-semibold text-foreground hover:border-brand"
                        >
                          Edit Profile
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          isProtectedOwner
                            ? 'border-brand/40 bg-brand/10 text-accent-text'
                            : ROLE_BADGE_STYLES[u.role] || ''
                        }`}
                      >
                        {isProtectedOwner && <LockIcon className="h-3 w-3" />}
                        <span>{getRoleLabel(u.role)}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stStyle.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${stStyle.dot}`} />
                        <span>{u.accountStatus}</span>
                      </span>
                    </div>

                    {!isLimitedDirectory && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-[11.5px] text-secondary tabular-nums">
                        <span>Last login: {u.lastLoginAt ? formatShortDate(u.lastLoginAt) : 'Never'}</span>
                        <span>Joined: {formatShortDate(u.createdAt)}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Desktop Compact Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-line bg-canvas/55 text-[11px] font-semibold uppercase tracking-[0.09em] text-secondary">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    {!isLimitedDirectory && <th className="px-3 py-3">Email</th>}
                    <th className="px-3 py-3">Assigned Role</th>
                    <th className="px-3 py-3">Status</th>
                    {!isLimitedDirectory && <th className="px-3 py-3">Last Login</th>}
                    {!isLimitedDirectory && <th className="px-3 py-3">Date Joined</th>}
                    {showActionsColumn && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredAdmins.map((u) => {
                    const isSelf = u.id === currentAdmin?.id
                    const isProtectedOwner = Boolean(
                      u.isProtectedSuperAdmin || u.role === ROLES.SUPER_ADMIN,
                    )
                    const stStyle = accountStatusStyle(u.accountStatus)
                    const isBusy = rowBusyId === u.id

                    return (
                      <tr key={u.id} className="transition-colors hover:bg-canvas/40">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            {u.profileImage ? (
                              <img
                                src={u.profileImage}
                                alt={u.fullName}
                                className="h-8 w-8 shrink-0 rounded-[8px] border border-line object-cover"
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className="grid h-8 w-8 shrink-0 place-content-center rounded-[8px] border border-brand/30 bg-brand/10 font-display text-[11.5px] font-extrabold text-accent-text"
                              >
                                {getInitials(u.fullName, u.email)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="truncate font-display text-[13.5px] font-bold text-foreground">
                                  {u.fullName}
                                </p>
                                {isSelf && (
                                  <span className="rounded bg-brand/15 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-accent-text">
                                    You
                                  </span>
                                )}
                              </div>
                              {u.jobTitle && (
                                <p className="truncate text-[11.5px] text-secondary">{u.jobTitle}</p>
                              )}
                            </div>
                          </div>
                        </td>

                        {!isLimitedDirectory && (
                          <td className="max-w-[200px] truncate px-3 py-3.5 text-[12.5px] text-secondary">
                            {u.email}
                          </td>
                        )}

                        <td className="whitespace-nowrap px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              isProtectedOwner
                                ? 'border-brand/40 bg-brand/10 text-accent-text'
                                : ROLE_BADGE_STYLES[u.role] || ''
                            }`}
                          >
                            {isProtectedOwner && <LockIcon className="h-3 w-3" />}
                            <span>{getRoleLabel(u.role)}</span>
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stStyle.pill}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${stStyle.dot}`} />
                            <span>{u.accountStatus}</span>
                          </span>
                        </td>

                        {!isLimitedDirectory && (
                          <td
                            title={u.lastLoginAt ? formatAdminDate(u.lastLoginAt) : 'Never signed in'}
                            className="whitespace-nowrap px-3 py-3.5 text-[12px] text-secondary tabular-nums"
                          >
                            {u.lastLoginAt ? formatShortDate(u.lastLoginAt) : 'Never'}
                          </td>
                        )}

                        {!isLimitedDirectory && (
                          <td className="whitespace-nowrap px-3 py-3.5 text-[12px] text-secondary tabular-nums">
                            {formatShortDate(u.createdAt)}
                          </td>
                        )}

                        {showActionsColumn && (
                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            {isProtectedOwner ? (
                              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-secondary">
                                <LockIcon className="h-3.5 w-3.5 text-accent-text" />
                                <span>Owner Locked</span>
                              </span>
                            ) : canManageUsers ? (
                              <UserRowActionMenu
                                user={u}
                                busy={isBusy}
                                onEdit={() => openEditModal(u)}
                                onToggleRole={() =>
                                  runRowAction(u.id, () =>
                                    onUpdateUser(u.id, {
                                      role:
                                        u.role === ROLES.CO_FOUNDER
                                          ? ROLES.TEAM_MEMBER
                                          : ROLES.CO_FOUNDER,
                                    }),
                                  )
                                }
                                onToggleSuspend={() =>
                                  runRowAction(u.id, () =>
                                    onUpdateUser(u.id, {
                                      accountStatus:
                                        u.accountStatus === ACCOUNT_STATUSES.SUSPENDED ||
                                        u.accountStatus === ACCOUNT_STATUSES.DISABLED
                                          ? ACCOUNT_STATUSES.ACTIVE
                                          : ACCOUNT_STATUSES.SUSPENDED,
                                    }),
                                  )
                                }
                                onResendInvite={() =>
                                  runRowAction(u.id, () => onResendInvitation(u.latestInvitation.id))
                                }
                                onRevokeInvite={() =>
                                  runRowAction(u.id, () => onRevokeInvitation(u.latestInvitation.id))
                                }
                                onSendReset={() => runRowAction(u.id, () => onSendPasswordReset(u))}
                                onRevokeSessions={() =>
                                  runRowAction(u.id, () => onRevokeUserSessions(u))
                                }
                                onRemove={() => setDeleteTarget(u)}
                              />
                            ) : canEditTeamMemberProfile && u.role === ROLES.TEAM_MEMBER ? (
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="h-[32px] rounded-[8px] border border-line-strong bg-canvas px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
                              >
                                Edit Profile
                              </button>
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

      {/* Edit User Modal (SUPER_ADMIN full edit / CO_FOUNDER basic Team Member edit) */}
      {editTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-user-modal-title"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/82 p-4 backdrop-blur-md"
            onClick={() => setEditTarget(null)}
          >
            <form
              onSubmit={handleSaveEdit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_32px_90px_rgba(0,0,0,0.6)]"
            >
              <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <h3 id="edit-user-modal-title" className="font-display text-[17px] font-bold text-foreground">
                    {canManageUsers ? 'Edit Dashboard User' : 'Edit Team Member Profile'}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-secondary">
                    {canManageUsers
                      ? editTarget.email
                      : 'Update basic profile details only. Email, role, status, and password cannot be changed here.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  aria-label="Close modal"
                  className="grid h-8 w-8 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <label htmlFor="eu-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Full Name *
                  </label>
                  <input
                    id="eu-name"
                    type="text"
                    required
                    minLength={2}
                    value={editForm.fullName}
                    onChange={(e) => setEditForm((p) => ({ ...p, fullName: e.target.value }))}
                    className={adminInputCls}
                  />
                </div>

                {canManageUsers && (
                  <div>
                    <label htmlFor="eu-job" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                      Job Title (Optional)
                    </label>
                    <input
                      id="eu-job"
                      type="text"
                      maxLength={80}
                      value={editForm.jobTitle}
                      onChange={(e) => setEditForm((p) => ({ ...p, jobTitle: e.target.value }))}
                      placeholder="e.g. Designer, Developer"
                      className={adminInputCls}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="eu-avatar" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Profile Photo URL (Optional)
                  </label>
                  <input
                    id="eu-avatar"
                    type="url"
                    value={editForm.profileImage}
                    onChange={(e) => setEditForm((p) => ({ ...p, profileImage: e.target.value }))}
                    placeholder="https://..."
                    className={adminInputCls}
                  />
                </div>

                {canManageUsers && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="eu-role" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                        Assigned Role
                      </label>
                      <select
                        id="eu-role"
                        value={editForm.role}
                        onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value }))}
                        className={adminInputCls}
                      >
                        <option value={ROLES.CO_FOUNDER}>Co-Founder</option>
                        <option value={ROLES.TEAM_MEMBER}>Team Member</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="eu-status" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                        Account Status
                      </label>
                      <select
                        id="eu-status"
                        value={editForm.accountStatus}
                        onChange={(e) => setEditForm((p) => ({ ...p, accountStatus: e.target.value }))}
                        className={adminInputCls}
                      >
                        {ACCOUNT_STATUS_LIST.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-line bg-canvas/40 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="min-h-[38px] rounded-[9px] border border-line-strong px-4 text-[13px] font-medium text-secondary hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="min-h-[38px] rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {editBusy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      {/* Remove Account Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Dashboard Account?"
        description={
          deleteTarget
            ? `Permanently remove dashboard access for "${deleteTarget.fullName}" (${deleteTarget.email})? Any active sessions and pending invitations will also be revoked.`
            : ''
        }
        confirmLabel="Remove Account"
        tone="danger"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
