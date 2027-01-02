import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useOutletContext } from 'react-router-dom'
import { updateAdminPassword, updateOwnAdminProfile } from '../../api.js'
import {
  ACCOUNT_STATUSES,
  ACCOUNT_STATUS_LIST,
  PERMISSIONS,
  ROLES,
  ROLE_LIST,
  ROLE_METADATA,
  getRoleLabel,
  hasPermission,
} from '../../config/rbac.js'
import { adminSecurityApi } from '../../services/adminCmsApi.js'
import { ADMIN_TOKEN_KEY, adminInputCls, formatAdminDate } from './adminUtils.js'
import { ConfirmDialog } from './projects/ProjectModals.jsx'
import { useModalLock } from './useModalLock.js'

const ROLE_BADGE_STYLES = {
  [ROLES.SUPER_ADMIN]: 'border-brand/40 bg-brand/12 text-accent-text',
  [ROLES.CO_FOUNDER]:
    'border-indigo-400/40 bg-indigo-500/12 text-indigo-300 [html[data-theme="light"]_&]:text-indigo-800',
  [ROLES.TEAM_MEMBER]: 'border-line-strong bg-canvas text-secondary',
}

function accountStatusStyle(status) {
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

function getInitials(name, email) {
  const src = String(name || email || '').trim()
  const parts = src.split(/\s+/).filter(Boolean)
  if (!parts.length) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function historyStatusBadge(status) {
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

function passwordStrength(pwd) {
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

function ShieldIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

function LockIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function UsersIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function ClockIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function DatabaseIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5" />
      <path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3" />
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

export default function AdminSecurityPage() {
  const { token, setSessionToken, clearSession, refreshData, notify } = useOutletContext()
  const [activeTab, setActiveTab] = useState('account') // 'account' | 'history' | 'roles' | 'governance'
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

  // Own Account Profile (All 3 roles via My Account)
  const [profileForm, setProfileForm] = useState({ fullName: '', profileImage: '' })
  const [profileBusy, setProfileBusy] = useState(false)

  // Change Password
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [pwdBusy, setPwdBusy] = useState(false)

  // 2FA State
  const [setupData, setSetupData] = useState(null)
  const [totpCode, setTotpCode] = useState('')
  const [backupCodes, setBackupCodes] = useState([])
  const [copiedSecret, setCopiedSecret] = useState(false)
  const [disablePwd, setDisablePwd] = useState('')
  const [twoFaBusy, setTwoFaBusy] = useState(false)

  // Logout all own devices
  const [logoutBusy, setLogoutBusy] = useState(false)

  // Login history filter
  const [historyFilter, setHistoryFilter] = useState('all')

  // Invite Dashboard User (SUPER_ADMIN only)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('all')
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    password: '',
    role: ROLES.TEAM_MEMBER,
    accountStatus: ACCOUNT_STATUSES.ACTIVE,
  })
  const [showNewUserPwd, setShowNewUserPwd] = useState(false)
  const [userBusy, setUserBusy] = useState(false)
  const [revokingId, setRevokingId] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deletingUser, setDeletingUser] = useState(false)

  // Edit Basic Team Member Profile (CO_FOUNDER & SUPER_ADMIN on TEAM_MEMBER rows)
  const [editProfileTarget, setEditProfileTarget] = useState(null)
  const [editProfileForm, setEditProfileForm] = useState({ fullName: '', profileImage: '' })
  const [editProfileBusy, setEditProfileBusy] = useState(false)

  // Non-destructive Database Health Check (SUPER_ADMIN & CO_FOUNDER)
  const [healthResult, setHealthResult] = useState(null)
  const [healthBusy, setHealthBusy] = useState(false)

  useModalLock(inviteOpen, () => setInviteOpen(false))
  useModalLock(Boolean(editProfileTarget), () => setEditProfileTarget(null))

  // Global Security & Invitation Settings (SUPER_ADMIN only)
  const [secSettings, setSecSettings] = useState(null)
  const [secSettingsBusy, setSecSettingsBusy] = useState(false)

  // Backup Download (SUPER_ADMIN only)
  const [backupBusy, setBackupBusy] = useState(false)

  const loadSecurity = useCallback(async () => {
    if (!token) return
    try {
      const res = await adminSecurityApi.getOverview(token)
      setData(res)
      if (res.currentAdmin) {
        setProfileForm({
          fullName: res.currentAdmin.fullName || '',
          profileImage: res.currentAdmin.profileImage || '',
        })
      }
      if (res.securitySettings) setSecSettings(res.securitySettings)
    } catch (err) {
      notify('error', err.message || 'Could not load security center.')
    } finally {
      setLoading(false)
    }
  }, [token, notify])

  useEffect(() => {
    if (!token) return undefined
    let active = true
    adminSecurityApi
      .getOverview(token)
      .then((res) => {
        if (!active) return
        setData(res)
        if (res.currentAdmin) {
          setProfileForm({
            fullName: res.currentAdmin.fullName || '',
            profileImage: res.currentAdmin.profileImage || '',
          })
        }
        if (res.securitySettings) setSecSettings(res.securitySettings)
      })
      .catch((err) => {
        if (active) notify('error', err.message || 'Could not load security center.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, notify])

  const handleOwnProfileSave = async (e) => {
    e.preventDefault()
    if (!token || profileBusy) return
    if (profileForm.fullName.trim().length < 2) {
      notify('error', 'Full name must be at least 2 characters.')
      return
    }
    setProfileBusy(true)
    try {
      await updateOwnAdminProfile(token, {
        fullName: profileForm.fullName.trim(),
        profileImage: profileForm.profileImage.trim(),
      })
      await Promise.all([loadSecurity(), refreshData()])
      notify('ok', 'Your account profile has been updated.')
    } catch (err) {
      notify('error', err.message || 'Could not update profile.')
    } finally {
      setProfileBusy(false)
    }
  }

  const openEditMemberProfile = (u) => {
    setEditProfileTarget(u)
    setEditProfileForm({
      fullName: u.fullName || '',
      profileImage: u.profileImage || '',
    })
  }

  const handleSaveTeamMemberProfile = async (e) => {
    e.preventDefault()
    if (!token || !editProfileTarget || editProfileBusy) return
    if (editProfileForm.fullName.trim().length < 2) {
      notify('error', 'Full name must be at least 2 characters.')
      return
    }
    setEditProfileBusy(true)
    try {
      await adminSecurityApi.updateTeamMemberProfile(token, editProfileTarget.id, {
        fullName: editProfileForm.fullName.trim(),
        profileImage: editProfileForm.profileImage.trim(),
      })
      setEditProfileTarget(null)
      await loadSecurity()
      notify('ok', 'Team Member profile updated.')
    } catch (err) {
      notify('error', err.message || 'Could not update Team Member profile.')
    } finally {
      setEditProfileBusy(false)
    }
  }

  const handleRunDbHealthCheck = async () => {
    if (!token || healthBusy) return
    setHealthBusy(true)
    try {
      const res = await adminSecurityApi.runDbHealthCheck(token)
      setHealthResult(res.health || null)
      notify('ok', `Database health check passed (${res.health?.latencyMs ?? 0} ms).`)
    } catch (err) {
      notify('error', err.message || 'Database health check failed.')
    } finally {
      setHealthBusy(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (!token || pwdBusy) return
    if (pwdForm.newPassword.length < 8) {
      notify('error', 'New password must be at least 8 characters long.')
      return
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      notify('error', 'New password and confirmation do not match.')
      return
    }
    setPwdBusy(true)
    try {
      const res = await updateAdminPassword(token, {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      })
      if (res.token) {
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(ADMIN_TOKEN_KEY, res.token)
        }
        setSessionToken?.(res.token)
      }
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      await Promise.all([loadSecurity(), refreshData(res.token || token)])
      notify('ok', 'Password updated securely. All other devices have been signed out.')
    } catch (err) {
      notify('error', err.message || 'Could not update password.')
    } finally {
      setPwdBusy(false)
    }
  }

  const handleStart2FA = async () => {
    if (!token || twoFaBusy) return
    setTwoFaBusy(true)
    try {
      const res = await adminSecurityApi.setup2FA(token)
      setSetupData({ secret: res.secret, otpauthUri: res.otpauthUri })
      setBackupCodes([])
      setTotpCode('')
    } catch (err) {
      notify('error', err.message || 'Could not initialize 2FA setup.')
    } finally {
      setTwoFaBusy(false)
    }
  }

  const handleVerifyEnable2FA = async (e) => {
    e.preventDefault()
    if (!token || twoFaBusy) return
    setTwoFaBusy(true)
    try {
      const res = await adminSecurityApi.enable2FA(token, totpCode)
      setBackupCodes(res.backupCodes || [])
      setSetupData(null)
      setTotpCode('')
      await Promise.all([loadSecurity(), refreshData()])
      notify('ok', 'Two-Factor Authentication enabled! Save your recovery codes now.')
    } catch (err) {
      notify('error', err.message || 'Invalid 6-digit code.')
    } finally {
      setTwoFaBusy(false)
    }
  }

  const handleDisable2FA = async (e) => {
    e.preventDefault()
    if (!token || twoFaBusy) return
    setTwoFaBusy(true)
    try {
      await adminSecurityApi.disable2FA(token, disablePwd)
      setDisablePwd('')
      setBackupCodes([])
      await Promise.all([loadSecurity(), refreshData()])
      notify('ok', 'Two-Factor Authentication disabled.')
    } catch (err) {
      notify('error', err.message || 'Could not disable 2FA.')
    } finally {
      setTwoFaBusy(false)
    }
  }

  const handleCopySecret = async () => {
    if (!setupData?.secret) return
    try {
      await navigator.clipboard.writeText(setupData.secret)
      setCopiedSecret(true)
      window.setTimeout(() => setCopiedSecret(false), 1800)
    } catch {
      notify('error', 'Could not copy setup key.')
    }
  }

  const handleLogoutAll = async (keepCurrent) => {
    if (!token || logoutBusy) return
    setLogoutBusy(true)
    try {
      const res = await adminSecurityApi.logoutAll(token, keepCurrent)
      if (keepCurrent && res.token) {
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(ADMIN_TOKEN_KEY, res.token)
        }
        setSessionToken?.(res.token)
        await loadSecurity()
        notify('ok', 'Signed out all other devices immediately.')
      } else {
        clearSession?.()
      }
    } catch (err) {
      notify('error', err.message || 'Could not revoke sessions.')
    } finally {
      setLogoutBusy(false)
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    if (!token || userBusy) return
    setUserBusy(true)
    try {
      await adminSecurityApi.createUser(token, newUser)
      setNewUser({
        fullName: '',
        email: '',
        password: '',
        role: secSettings?.defaultInviteRole || ROLES.TEAM_MEMBER,
        accountStatus: secSettings?.defaultInviteStatus || ACCOUNT_STATUSES.ACTIVE,
      })
      setInviteOpen(false)
      await loadSecurity()
      notify('ok', 'Dashboard user invited successfully.')
    } catch (err) {
      notify('error', err.message || 'Could not invite dashboard user.')
    } finally {
      setUserBusy(false)
    }
  }

  const handleUpdateUser = async (userId, patch) => {
    try {
      await adminSecurityApi.updateUser(token, userId, patch)
      await loadSecurity()
      notify('ok', 'User role or account status updated.')
    } catch (err) {
      notify('error', err.message || 'Could not update user.')
    }
  }

  const handleRevokeUserSessions = async (user) => {
    if (!token || revokingId) return
    setRevokingId(user.id)
    try {
      const res = await adminSecurityApi.revokeUserSessions(token, user.id)
      await loadSecurity()
      notify('ok', res.message || `Revoked active sessions for ${user.email}.`)
    } catch (err) {
      notify('error', err.message || 'Could not revoke user sessions.')
    } finally {
      setRevokingId('')
    }
  }

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget || deletingUser) return
    setDeletingUser(true)
    try {
      await adminSecurityApi.deleteUser(token, deleteTarget.id)
      setDeleteTarget(null)
      await loadSecurity()
      notify('ok', `Removed dashboard account for ${deleteTarget.email}.`)
    } catch (err) {
      notify('error', err.message || 'Could not remove dashboard user.')
    } finally {
      setDeletingUser(false)
    }
  }

  const handleSaveGlobalSettings = async (e) => {
    e.preventDefault()
    if (!token || !secSettings || secSettingsBusy) return
    setSecSettingsBusy(true)
    try {
      const res = await adminSecurityApi.updateSecuritySettings(token, secSettings)
      setSecSettings(res.securitySettings)
      notify('ok', 'Global security and invitation settings saved.')
    } catch (err) {
      notify('error', err.message || 'Could not save global security settings.')
    } finally {
      setSecSettingsBusy(false)
    }
  }

  const handleDownloadBackup = async () => {
    if (!token || backupBusy) return
    setBackupBusy(true)
    try {
      await adminSecurityApi.downloadBackup(token)
      await refreshData()
      notify('ok', 'Full JSON database backup downloaded.')
    } catch (err) {
      notify('error', err.message || 'Backup export failed.')
    } finally {
      setBackupBusy(false)
    }
  }

  const filteredHistory = useMemo(() => {
    const list = data?.loginHistory || []
    if (historyFilter === 'success') return list.filter((h) => h.status === 'success')
    if (historyFilter === 'failed') return list.filter((h) => h.status === 'failed' || h.status === '2fa_failed')
    return list
  }, [data?.loginHistory, historyFilter])

  const filteredAdmins = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    return (data?.admins || []).filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false
      if (
        q &&
        !(u.fullName || '').toLowerCase().includes(q) &&
        !(u.email || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [data?.admins, userSearch, userRoleFilter])

  const roleCounts = useMemo(() => {
    const map = {
      [ROLES.SUPER_ADMIN]: 0,
      [ROLES.CO_FOUNDER]: 0,
      [ROLES.TEAM_MEMBER]: 0,
    }
    ;(data?.admins || []).forEach((u) => {
      if (map[u.role] !== undefined) map[u.role] += 1
    })
    return map
  }, [data?.admins])

  const totalBackupRecords = useMemo(
    () => Object.values(data?.backupSummary || {}).reduce((acc, n) => acc + (Number(n) || 0), 0),
    [data?.backupSummary],
  )

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-[14px] border border-line bg-surface" />
        <div className="h-72 animate-pulse rounded-[14px] border border-line bg-surface" />
      </div>
    )
  }

  const currentAdmin = data.currentAdmin
  const role = currentAdmin?.role
  const isSuperAdmin = role === ROLES.SUPER_ADMIN
  const canViewAudit = hasPermission(role, PERMISSIONS.SECURITY_AUDIT_LOGS)
  const canViewOwnHistory = hasPermission(role, PERMISSIONS.SECURITY_OWN_HISTORY)
  const canViewHistoryTab = canViewAudit || canViewOwnHistory
  const canViewUsers = hasPermission(role, PERMISSIONS.USERS_READ)
  const canViewLimitedUsers = hasPermission(role, PERMISSIONS.USERS_READ_LIMITED)
  const canViewDirectoryTab = canViewUsers || canViewLimitedUsers
  const canManageUsers = hasPermission(role, PERMISSIONS.USERS_INVITE)
  const canEditTeamMemberProfile = hasPermission(role, PERMISSIONS.USERS_EDIT_TEAM_MEMBER_PROFILE)
  const canViewDbStatus = hasPermission(role, PERMISSIONS.DB_STATUS)
  const canDbHealthCheck = hasPermission(role, PERMISSIONS.DB_HEALTH_CHECK)
  const canManageGlobal = hasPermission(role, PERMISSIONS.SECURITY_MANAGE_GLOBAL)
  const canExportBackup = hasPermission(role, PERMISSIONS.BACKUPS_EXPORT)
  const canViewGovernanceTab = canViewDbStatus || canDbHealthCheck || canManageGlobal || canExportBackup

  const isLimitedDirectory = data.directoryScope === 'limited'
  const isOwnAuditScope = data.auditScope === 'own'
  const activityLogs = data.activityLogs || []

  const strength = passwordStrength(pwdForm.newPassword)

  const TABS = [
    { id: 'account', label: 'My Account & 2FA', icon: <LockIcon />, visible: true },
    {
      id: 'history',
      label: isOwnAuditScope ? 'My History' : 'Login & Activity',
      count: (data.loginHistory?.length || 0) + activityLogs.length,
      icon: <ClockIcon />,
      visible: canViewHistoryTab,
    },
    {
      id: 'roles',
      label: isLimitedDirectory ? 'Team Directory' : 'Roles & Users',
      count: data.admins?.length || 0,
      icon: <UsersIcon />,
      visible: canViewDirectoryTab,
    },
    {
      id: 'governance',
      label: canManageGlobal || canExportBackup ? 'Database & Policies' : 'Database Health',
      icon: <DatabaseIcon />,
      visible: canViewGovernanceTab,
    },
  ].filter((t) => t.visible)

  const effectiveTab = TABS.some((t) => t.id === activeTab) ? activeTab : 'account'

  return (
    <div className="space-y-6">
      {/* Executive Security Posture Header */}
      <section className="rounded-[14px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-content-center rounded-[11px] border border-brand/30 bg-brand/12 text-accent-text">
              <ShieldIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-[19px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[21px]">
                Security &amp; Role-Based Access Control
              </h2>
              <p className="mt-0.5 text-[13.5px] text-secondary">
                Three fixed dashboard authorization roles (Super Admin, Co-Founder, Team Member) — kept strictly separate from public job titles.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold ${
                currentAdmin?.twoFactorEnabled
                  ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                  : 'border-amber-400/35 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  currentAdmin?.twoFactorEnabled ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span>2FA: {currentAdmin?.twoFactorEnabled ? 'Protected' : 'Not Enabled'}</span>
            </span>

            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold uppercase tracking-wider ${ROLE_BADGE_STYLES[role] || ROLE_BADGE_STYLES[ROLES.TEAM_MEMBER]}`}>
              {getRoleLabel(role)}
            </span>
          </div>
        </div>
      </section>

      {/* Modern Segmented Navigation Bar */}
      <div
        role="tablist"
        aria-label="Security sections"
        className="flex flex-wrap gap-1.5 rounded-[12px] border border-line bg-surface/80 p-1.5"
      >
        {TABS.map((tab) => {
          const active = effectiveTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-[9px] px-3.5 text-[13px] font-semibold transition-all ${
                active
                  ? 'bg-brand text-navy shadow-xs'
                  : 'text-secondary hover:bg-canvas/70 hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    active ? 'bg-navy/15 text-navy' : 'bg-canvas text-secondary'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* TAB 1: MY ACCOUNT PROFILE, OWN PASSWORD, 2FA & SESSIONS */}
      {effectiveTab === 'account' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* My Account Profile (All 3 Roles) */}
          <form
            onSubmit={handleOwnProfileSave}
            className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-12"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                {profileForm.profileImage ? (
                  <img
                    src={profileForm.profileImage}
                    alt={profileForm.fullName || currentAdmin?.fullName}
                    className="h-12 w-12 shrink-0 rounded-[11px] border border-line object-cover"
                  />
                ) : (
                  <span className="grid h-12 w-12 shrink-0 place-content-center rounded-[11px] border border-brand/30 bg-brand/10 font-display text-[15px] font-extrabold text-accent-text">
                    {getInitials(profileForm.fullName || currentAdmin?.fullName, currentAdmin?.email)}
                  </span>
                )}
                <div>
                  <h3 className="font-display text-[16.5px] font-bold text-foreground">
                    My Account Profile
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-secondary">
                    {currentAdmin?.email} · Role: <strong className="text-foreground">{getRoleLabel(role)}</strong> (managed by Super Admin)
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={profileBusy}
                className="min-h-[38px] shrink-0 rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {profileBusy ? 'Saving...' : 'Save Profile'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sec-own-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Full Name
                </label>
                <input
                  id="sec-own-name"
                  type="text"
                  required
                  minLength={2}
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Your full name"
                  className={adminInputCls}
                />
              </div>

              <div>
                <label htmlFor="sec-own-avatar" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Profile Photo URL (Optional)
                </label>
                <input
                  id="sec-own-avatar"
                  type="url"
                  value={profileForm.profileImage}
                  onChange={(e) => setProfileForm((p) => ({ ...p, profileImage: e.target.value }))}
                  placeholder="https://..."
                  className={adminInputCls}
                />
              </div>
            </div>
          </form>

          <form
            onSubmit={handlePasswordChange}
            className="flex flex-col justify-between space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-6"
          >
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-content-center rounded-[9px] border border-line bg-canvas text-accent-text">
                  <LockIcon />
                </span>
                <div>
                  <h3 className="font-display text-[16.5px] font-bold text-foreground">Change Password</h3>
                  <p className="mt-0.5 text-[12.5px] text-secondary">
                    Updates your own password and automatically revokes your other active sessions.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="sec-pwd-cur" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                  Current Password
                </label>
                <input
                  id="sec-pwd-cur"
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  className={adminInputCls}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="sec-pwd-new" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    New Password
                  </label>
                  <input
                    id="sec-pwd-new"
                    type="password"
                    required
                    minLength={8}
                    placeholder="Min 8 characters"
                    value={pwdForm.newPassword}
                    onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                    className={adminInputCls}
                  />
                </div>
                <div>
                  <label htmlFor="sec-pwd-conf" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Confirm Password
                  </label>
                  <input
                    id="sec-pwd-conf"
                    type="password"
                    required
                    minLength={8}
                    placeholder="Re-enter password"
                    value={pwdForm.confirmPassword}
                    onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    className={adminInputCls}
                  />
                </div>
              </div>

              {pwdForm.newPassword && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-secondary">Password strength</span>
                    <span className="font-semibold text-foreground">{strength.label}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                    <div
                      className={`h-full transition-all duration-300 ${strength.bar}`}
                      style={{ width: `${strength.pct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={pwdBusy}
                className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {pwdBusy ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>

          <div className="flex flex-col justify-between space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-content-center rounded-[9px] border border-line bg-canvas text-accent-text">
                    <ShieldIcon />
                  </span>
                  <div>
                    <h3 className="font-display text-[16.5px] font-bold text-foreground">
                      Two-Factor Authentication
                    </h3>
                    <p className="mt-0.5 text-[12.5px] text-secondary">
                      Protect your sign-in with Google Authenticator, Authy, or 1Password (TOTP).
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    currentAdmin?.twoFactorEnabled
                      ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                      : 'border-line bg-canvas text-secondary'
                  }`}
                >
                  {currentAdmin?.twoFactorEnabled ? 'Active' : 'Off'}
                </span>
              </div>

              {backupCodes.length > 0 && (
                <div className="space-y-2 rounded-[11px] border border-emerald-400/35 bg-emerald-500/10 p-4">
                  <p className="text-[13px] font-bold text-emerald-300 [html[data-theme='light']_&]:text-emerald-900">
                    Save Your One-Time Recovery Codes
                  </p>
                  <p className="text-[12px] text-secondary">
                    Store these securely. Each code works once if you lose access to your authenticator app.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[13px] font-semibold text-foreground sm:grid-cols-3">
                    {backupCodes.map((c) => (
                      <span key={c} className="rounded-[7px] border border-line bg-canvas px-2.5 py-1.5 text-center">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {setupData && (
                <form onSubmit={handleVerifyEnable2FA} className="space-y-3 rounded-[11px] border border-line bg-canvas/70 p-4">
                  <p className="text-[12.5px] font-medium text-foreground">
                    1. Add this setup key in Google Authenticator or Authy:
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-line-strong bg-surface px-3 py-2 font-mono text-[13px] font-bold tracking-wider text-accent-text">
                    <span className="break-all">{setupData.secret}</span>
                    <button
                      type="button"
                      onClick={handleCopySecret}
                      className="rounded-md border border-line bg-canvas px-2.5 py-1 font-sans text-[11.5px] font-semibold text-foreground hover:border-brand"
                    >
                      {copiedSecret ? 'Copied!' : 'Copy Key'}
                    </button>
                  </div>
                  <div>
                    <label htmlFor="sec-totp-code" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                      2. Enter the 6-digit verification code:
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="sec-totp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={totpCode}
                        onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className={adminInputCls}
                      />
                      <button
                        type="submit"
                        disabled={twoFaBusy || totpCode.length < 6}
                        className="shrink-0 rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy disabled:opacity-55"
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {!currentAdmin?.twoFactorEnabled && !setupData && (
                <div className="rounded-[11px] border border-line bg-canvas/60 p-4 text-[13px] text-secondary">
                  Adding 2FA requires a 6-digit time-based verification code every time someone signs in with your email and password.
                </div>
              )}

              {currentAdmin?.twoFactorEnabled && (
                <form onSubmit={handleDisable2FA} className="space-y-2.5 border-t border-line pt-4">
                  <label htmlFor="sec-disable-2fa" className="block text-[12.5px] font-medium text-secondary">
                    Enter your current password to turn off 2FA
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="sec-disable-2fa"
                      type="password"
                      required
                      value={disablePwd}
                      onChange={(e) => setDisablePwd(e.target.value)}
                      placeholder="Current password"
                      className={adminInputCls}
                    />
                    <button
                      type="submit"
                      disabled={twoFaBusy}
                      className="shrink-0 rounded-[9px] border border-rose-400/40 px-4 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10"
                    >
                      Disable 2FA
                    </button>
                  </div>
                </form>
              )}
            </div>

            {!currentAdmin?.twoFactorEnabled && !setupData && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleStart2FA}
                  disabled={twoFaBusy}
                  className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {twoFaBusy ? 'Generating Secret...' : 'Set Up 2FA Authenticator'}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-[14px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6 lg:col-span-12">
            <div>
              <h3 className="font-display text-[16.5px] font-bold text-foreground">
                Your Active Sessions
              </h3>
              <p className="mt-0.5 text-[13px] text-secondary">
                Sign out your own sessions across browsers and phones instantly (Session version #{currentAdmin?.sessionVersion ?? 0}).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => handleLogoutAll(true)}
                className="min-h-[38px] rounded-[9px] border border-line-strong bg-canvas px-4 text-[13px] font-semibold text-foreground hover:border-brand hover:text-accent-text disabled:opacity-55"
              >
                Sign Out Other Devices
              </button>
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => handleLogoutAll(false)}
                className="min-h-[38px] rounded-[9px] border border-rose-400/40 px-4 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 disabled:opacity-55 [html[data-theme='light']_&]:text-rose-700"
              >
                Logout All Devices
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LOGIN HISTORY & ACTIVITY LOGS (SCOPED BY ROLE) */}
      {effectiveTab === 'history' && canViewHistoryTab && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/35 px-5 py-4">
              <div>
                <h3 className="font-display text-[16.5px] font-bold text-foreground">
                  {isOwnAuditScope ? 'Your Sign-In History' : 'Sign-In Audit Log'}
                </h3>
                <p className="mt-0.5 text-[12.5px] text-secondary">
                  {isOwnAuditScope
                    ? 'Shows sign-in events for your own account only.'
                    : 'Tracks successful logins, failed password attempts, 2FA failures, and password resets across all accounts.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 rounded-[9px] border border-line bg-canvas p-1 text-[12px] font-semibold">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'success', label: 'Success' },
                  { id: 'failed', label: 'Failed' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHistoryFilter(opt.id)}
                    className={`rounded-[7px] px-2.5 py-1 transition-colors ${
                      historyFilter === opt.id
                        ? 'bg-brand text-navy'
                        : 'text-secondary hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {!filteredHistory.length ? (
              <p className="p-8 text-center text-[14px] text-secondary">No matching login events found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13.5px]">
                  <thead className="border-b border-line bg-canvas/55 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                    <tr>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Account</th>
                      <th className="px-5 py-3">Device / Browser</th>
                      {!isOwnAuditScope && <th className="px-5 py-3">IP Address</th>}
                      <th className="px-5 py-3 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredHistory.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-canvas/40">
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${historyStatusBadge(item.status)}`}>
                            {item.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-foreground">{item.email}</td>
                        <td className="px-5 py-3.5 text-secondary">{item.deviceLabel}</td>
                        {!isOwnAuditScope && (
                          <td className="px-5 py-3.5">
                            <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-[11.5px] text-secondary">
                              {item.ip || '—'}
                            </span>
                          </td>
                        )}
                        <td className="px-5 py-3.5 text-right text-[12.5px] text-secondary tabular-nums">
                          {formatAdminDate(item.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Activity Logs */}
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas/35 px-5 py-4">
              <div>
                <h3 className="font-display text-[16.5px] font-bold text-foreground">
                  {isOwnAuditScope ? 'Your Activity Logs' : 'Dashboard Activity Logs'}
                </h3>
                <p className="mt-0.5 text-[12.5px] text-secondary">
                  {isOwnAuditScope
                    ? 'Recent dashboard actions recorded under your account.'
                    : 'Recent content, settings, user, and security changes across the dashboard.'}
                </p>
              </div>
              <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11.5px] font-semibold text-secondary tabular-nums">
                {activityLogs.length}
              </span>
            </div>

            {!activityLogs.length ? (
              <p className="p-8 text-center text-[14px] text-secondary">No activity recorded yet.</p>
            ) : (
              <div className="divide-y divide-line">
                {activityLogs.map((log) => (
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
        </div>
      )}

      {/* TAB 3: FIXED THREE-ROLE RBAC & DASHBOARD USERS */}
      {effectiveTab === 'roles' && canViewDirectoryTab && (
        <div className="space-y-6">
          {/* Fixed Three-Role Matrix */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {ROLE_LIST.map((roleKey) => {
              const card = ROLE_METADATA[roleKey]
              const count = roleCounts[roleKey] || 0
              return (
                <div
                  key={roleKey}
                  className="flex flex-col justify-between rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-line-strong"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-[16px] font-bold text-foreground">
                        {card.label}
                      </h3>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${ROLE_BADGE_STYLES[roleKey]}`}>
                        {card.badge}
                      </span>
                    </div>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-secondary">
                      {card.summary}
                    </p>
                    <ul className="mt-3.5 space-y-2 border-t border-line pt-3.5">
                      {card.capabilities.map((cap) => (
                        <li key={cap} className="flex items-start gap-2 text-[12.5px] text-foreground/90">
                          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-4 border-t border-line pt-3 text-[11.5px] font-semibold text-secondary">
                    {count} {count === 1 ? 'assigned account' : 'assigned accounts'}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Dashboard Users Directory (Clean Structured Table + Search + Invite Button) */}
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
            <div className="flex flex-col justify-between gap-4 border-b border-line bg-canvas/35 px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display text-[17px] font-bold text-foreground">
                    Dashboard Users
                  </h3>
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11.5px] font-semibold text-secondary tabular-nums">
                    {(data.admins || []).length}
                  </span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-secondary">
                  {isLimitedDirectory
                    ? 'Limited directory view. Private emails, 2FA details, and account controls are hidden for Team Members.'
                    : 'Public job titles (Founder, HR, Developer, Designer, Marketing Manager) remain separate in Team Members.'}
                </p>
              </div>

              {canManageUsers && (
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="inline-flex h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
                >
                  <span>+ Invite User</span>
                </button>
              )}
            </div>

            {/* Search & Role Filter Strip */}
            <div className="grid grid-cols-1 gap-2.5 border-b border-line bg-canvas/20 px-5 py-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search dashboard users by name or email..."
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
                  <option value="all">All Roles ({(data.admins || []).length})</option>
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
              <div className="overflow-x-auto">
                <table className={`w-full text-left text-[13.5px] ${isLimitedDirectory ? '' : 'min-w-[760px]'}`}>
                  <thead className="border-b border-line bg-canvas/55 text-[11px] font-semibold uppercase tracking-[0.1em] text-secondary">
                    <tr>
                      <th className="px-5 py-3">User</th>
                      <th className="px-4 py-3">Dashboard Role</th>
                      <th className="px-4 py-3">Account Status</th>
                      {!isLimitedDirectory && <th className="px-4 py-3">2FA &amp; Activity</th>}
                      {!isLimitedDirectory && <th className="px-5 py-3 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredAdmins.map((u) => {
                      const isSelf = u.id === currentAdmin?.id
                      const isProtectedOwner = Boolean(
                        u.isProtectedSuperAdmin || u.role === ROLES.SUPER_ADMIN,
                      )
                      const stStyle = accountStatusStyle(u.accountStatus)

                      return (
                        <tr
                          key={u.id}
                          className="transition-colors hover:bg-canvas/40"
                        >
                          {/* Column 1: User Identity */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {u.profileImage ? (
                                <img
                                  src={u.profileImage}
                                  alt={u.fullName}
                                  className="h-9 w-9 shrink-0 rounded-[9px] border border-line object-cover"
                                />
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className="grid h-9 w-9 shrink-0 place-content-center rounded-[9px] border border-brand/30 bg-brand/10 font-display text-[12px] font-extrabold text-accent-text"
                                >
                                  {getInitials(u.fullName, u.email)}
                                </span>
                              )}

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate font-display text-[14px] font-bold text-foreground">
                                    {u.fullName}
                                  </p>
                                  {isSelf && (
                                    <span className="rounded bg-brand/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-text">
                                      You
                                    </span>
                                  )}
                                </div>
                                {!isLimitedDirectory && u.email && (
                                  <p className="truncate text-[12.5px] text-secondary">{u.email}</p>
                                )}
                                {!isLimitedDirectory && u.invitedBy && (
                                  <p className="mt-0.5 truncate text-[11px] text-secondary/75">
                                    Invited by {u.invitedBy}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Column 2: Dashboard Role */}
                          <td className="px-4 py-4">
                            {isProtectedOwner ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 px-2.5 py-1 text-[11.5px] font-semibold text-accent-text">
                                <LockIcon className="h-3 w-3" />
                                <span>Super Admin</span>
                              </span>
                            ) : canManageUsers ? (
                              <select
                                aria-label={`Dashboard role for ${u.email}`}
                                value={u.role}
                                onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                                className="h-[34px] rounded-[8px] border border-line-strong bg-canvas px-2.5 text-[12.5px] font-semibold text-foreground outline-none transition-colors hover:border-brand focus:border-brand"
                              >
                                <option value={ROLES.CO_FOUNDER}>Co-Founder</option>
                                <option value={ROLES.TEAM_MEMBER}>Team Member</option>
                              </select>
                            ) : (
                              <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${ROLE_BADGE_STYLES[u.role] || ''}`}>
                                {getRoleLabel(u.role)}
                              </span>
                            )}
                          </td>

                          {/* Column 3: Account Status (No duplicate pill + dropdown) */}
                          <td className="px-4 py-4">
                            {isProtectedOwner || !canManageUsers ? (
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${stStyle.pill}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${stStyle.dot}`} />
                                <span>{u.accountStatus}</span>
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-2">
                                <span className={`h-2 w-2 shrink-0 rounded-full ${stStyle.dot}`} aria-hidden="true" />
                                <select
                                  aria-label={`Account status for ${u.email}`}
                                  value={u.accountStatus}
                                  onChange={(e) =>
                                    handleUpdateUser(u.id, { accountStatus: e.target.value })
                                  }
                                  className="h-[34px] rounded-[8px] border border-line-strong bg-canvas px-2.5 text-[12.5px] font-semibold text-foreground outline-none transition-colors hover:border-brand focus:border-brand"
                                >
                                  {ACCOUNT_STATUS_LIST.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </td>

                          {/* Column 4: 2FA & Activity */}
                          {!isLimitedDirectory && (
                            <td className="px-4 py-4">
                              <div className="space-y-1 text-[12px]">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                    u.twoFactorEnabled
                                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                                      : 'border-line bg-canvas text-secondary'
                                  }`}
                                >
                                  2FA: {u.twoFactorEnabled ? 'Enabled' : 'Off'}
                                </span>
                                <p className="text-[11.5px] text-secondary tabular-nums">
                                  {u.lastLoginAt ? formatAdminDate(u.lastLoginAt) : 'Never signed in'}
                                </p>
                              </div>
                            </td>
                          )}

                          {/* Column 5: Actions */}
                          {!isLimitedDirectory && (
                            <td className="px-5 py-4 text-right">
                              {isProtectedOwner ? (
                                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-secondary">
                                  <LockIcon className="h-3.5 w-3.5 text-accent-text" />
                                  <span>Owner Protected</span>
                                </span>
                              ) : canManageUsers ? (
                                <div className="inline-flex items-center justify-end gap-2">
                                  {u.role === ROLES.TEAM_MEMBER && (
                                    <button
                                      type="button"
                                      onClick={() => openEditMemberProfile(u)}
                                      className="h-[34px] rounded-[8px] border border-line-strong bg-canvas px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
                                    >
                                      Edit Profile
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={revokingId === u.id}
                                    onClick={() => handleRevokeUserSessions(u)}
                                    title="Sign this user out of all active devices"
                                    className="h-[34px] rounded-[8px] border border-line-strong bg-canvas px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-amber-400/60 hover:text-amber-300 disabled:opacity-50"
                                  >
                                    {revokingId === u.id ? 'Revoking...' : 'Revoke'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(u)}
                                    title="Delete dashboard account"
                                    className="h-[34px] rounded-[8px] border border-rose-400/35 px-3 text-[12px] font-semibold text-rose-400 transition-colors hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
                                  >
                                    Delete
                                  </button>
                                </div>
                              ) : canEditTeamMemberProfile && u.role === ROLES.TEAM_MEMBER ? (
                                <button
                                  type="button"
                                  onClick={() => openEditMemberProfile(u)}
                                  className="h-[34px] rounded-[8px] border border-line-strong bg-canvas px-3 text-[12px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
                                >
                                  Edit Profile
                                </button>
                              ) : (
                                <span className="text-[12px] text-secondary">View only</span>
                              )}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Clean Invite Dashboard User Modal (SUPER_ADMIN ONLY) */}
          {canManageUsers &&
            inviteOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="invite-user-modal-title"
                className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/82 p-4 backdrop-blur-md"
                onClick={() => setInviteOpen(false)}
              >
                <form
                  onSubmit={handleCreateUser}
                  onClick={(e) => e.stopPropagation()}
                  className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_32px_90px_rgba(0,0,0,0.6)]"
                >
                  <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4">
                    <div>
                      <h3 id="invite-user-modal-title" className="font-display text-[17.5px] font-bold text-foreground">
                        Invite Dashboard User
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-secondary">
                        Assign a fixed dashboard authorization role. Super Admin remains reserved for the owner.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInviteOpen(false)}
                      aria-label="Close invite modal"
                      className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
                    >
                      ✕
                    </button>
                  </div>

                  <div data-lenis-prevent className="admin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="new-admin-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                          Full Name *
                        </label>
                        <input
                          id="new-admin-name"
                          type="text"
                          required
                          autoFocus
                          placeholder="e.g. Ali Raza"
                          value={newUser.fullName}
                          onChange={(e) => setNewUser((u) => ({ ...u, fullName: e.target.value }))}
                          className={adminInputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="new-admin-email" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                          Email Address *
                        </label>
                        <input
                          id="new-admin-email"
                          type="email"
                          required
                          placeholder="member@syedahmad.site"
                          value={newUser.email}
                          onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                          className={adminInputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label htmlFor="new-admin-pwd" className="text-[12.5px] font-medium text-foreground">
                          Initial Password *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowNewUserPwd((v) => !v)}
                          className="text-[11.5px] font-semibold text-accent-text hover:underline"
                        >
                          {showNewUserPwd ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      <input
                        id="new-admin-pwd"
                        type={showNewUserPwd ? 'text' : 'password'}
                        required
                        minLength={8}
                        placeholder="At least 8 characters"
                        value={newUser.password}
                        onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                        className={adminInputCls}
                      />
                    </div>

                    {/* Visual Role Picker Cards */}
                    <div>
                      <span className="mb-2 block text-[12.5px] font-medium text-foreground">
                        Dashboard Authorization Role
                      </span>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {[ROLES.CO_FOUNDER, ROLES.TEAM_MEMBER].map((rk) => {
                          const meta = ROLE_METADATA[rk]
                          const selected = newUser.role === rk
                          return (
                            <button
                              key={rk}
                              type="button"
                              onClick={() => setNewUser((u) => ({ ...u, role: rk }))}
                              className={`rounded-[11px] border p-3.5 text-left transition-all ${
                                selected
                                  ? 'border-brand bg-brand/10'
                                  : 'border-line bg-canvas/60 hover:border-line-strong'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display text-[14px] font-bold text-foreground">
                                  {meta.label}
                                </span>
                                <span
                                  className={`h-4 w-4 rounded-full border-2 ${
                                    selected ? 'border-brand bg-brand' : 'border-line-strong'
                                  }`}
                                />
                              </div>
                              <p className="mt-1 text-[11.5px] leading-relaxed text-secondary">
                                {rk === ROLES.CO_FOUNDER
                                  ? 'Manage & publish content, services, CRM, team & view audit logs.'
                                  : 'Draft projects & blogs, upload media, and view dashboard data.'}
                              </p>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="new-admin-status" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                        Initial Account Status
                      </label>
                      <select
                        id="new-admin-status"
                        value={newUser.accountStatus}
                        onChange={(e) => setNewUser((u) => ({ ...u, accountStatus: e.target.value }))}
                        className={adminInputCls}
                      >
                        <option value={ACCOUNT_STATUSES.ACTIVE}>Active — Can sign in immediately</option>
                        <option value={ACCOUNT_STATUSES.PENDING}>Pending — Requires Super Admin activation</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-line bg-canvas/40 px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => setInviteOpen(false)}
                      className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13px] font-medium text-secondary hover:text-foreground"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={userBusy}
                      className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                    >
                      {userBusy ? 'Inviting...' : 'Send Invite & Create Account'}
                    </button>
                  </div>
                </form>
              </div>,
              document.body,
            )}
        </div>
      )}

      {/* TAB 4: DATABASE HEALTH (CO_FOUNDER + SUPER_ADMIN) & POLICIES/BACKUPS (SUPER_ADMIN ONLY) */}
      {effectiveTab === 'governance' && canViewGovernanceTab && (
        <div className="space-y-6">
          {(canViewDbStatus || canDbHealthCheck) && (
            <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas text-accent-text">
                    <DatabaseIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[17px] font-bold text-foreground">
                        Database Connection &amp; Health Check
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          data.dbStatus?.connected
                            ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                            : 'border-rose-400/35 bg-rose-500/10 text-rose-300 [html[data-theme="light"]_&]:text-rose-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            data.dbStatus?.connected ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                        />
                        <span>{data.dbStatus?.connected ? 'Connected' : 'Offline'}</span>
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-secondary">
                      Read-only connectivity diagnostics ({data.dbStatus?.engine || 'MongoDB'}). No credentials, drops, resets, or write operations are exposed here.
                    </p>
                  </div>
                </div>

                {canDbHealthCheck && (
                  <button
                    type="button"
                    disabled={healthBusy}
                    onClick={handleRunDbHealthCheck}
                    className="shrink-0 min-h-[40px] rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                  >
                    {healthBusy ? 'Running Check...' : 'Run Health Check'}
                  </button>
                )}
              </div>

              {healthResult && (
                <div className="space-y-3 rounded-[12px] border border-line bg-canvas/55 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <span className="font-semibold text-emerald-300 [html[data-theme='light']_&]:text-emerald-800">
                      Status: {healthResult.status} · Ping Latency: {healthResult.latencyMs} ms
                    </span>
                    <span className="text-secondary tabular-nums">
                      Checked {formatAdminDate(healthResult.checkedAt)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                    {Object.entries(healthResult.collections || {}).map(([key, count]) => (
                      <div key={key} className="rounded-[9px] border border-line bg-surface p-3">
                        <p className="text-[10.5px] font-semibold uppercase tracking-wider text-secondary">
                          {key}
                        </p>
                        <p className="mt-1 font-display text-lg font-extrabold text-foreground tabular-nums">
                          {count}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {canManageGlobal && secSettings && (
            <form
              onSubmit={handleSaveGlobalSettings}
              className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6"
            >
              <div>
                <h3 className="font-display text-[17px] font-bold text-foreground">
                  Global Security &amp; Invitation Settings
                </h3>
                <p className="mt-0.5 text-[13px] text-secondary">
                  Restricted strictly to Super Admin. Controls invitation policies and session defaults across the agency dashboard.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[11px] border border-line bg-canvas/60 p-4">
                  <div>
                    <p className="text-[13.5px] font-semibold text-foreground">Allow User Invitations</p>
                    <p className="text-[12px] text-secondary">Enable creating new Co-Founder or Team Member accounts</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(secSettings.allowInvitations)}
                    onChange={(e) =>
                      setSecSettings((s) => ({ ...s, allowInvitations: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#22D3EE]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[11px] border border-line bg-canvas/60 p-4">
                  <div>
                    <p className="text-[13.5px] font-semibold text-foreground">Recommend 2FA for Co-Founders</p>
                    <p className="text-[12px] text-secondary">Flag Co-Founder accounts without authenticator 2FA</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(secSettings.require2FAForCoFounders)}
                    onChange={(e) =>
                      setSecSettings((s) => ({ ...s, require2FAForCoFounders: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#22D3EE]"
                  />
                </label>

                <div>
                  <label htmlFor="glob-def-role" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Default Invited Role
                  </label>
                  <select
                    id="glob-def-role"
                    value={secSettings.defaultInviteRole || ROLES.TEAM_MEMBER}
                    onChange={(e) =>
                      setSecSettings((s) => ({ ...s, defaultInviteRole: e.target.value }))
                    }
                    className={adminInputCls}
                  >
                    <option value={ROLES.TEAM_MEMBER}>Team Member</option>
                    <option value={ROLES.CO_FOUNDER}>Co-Founder</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="glob-def-status" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Default Invited Account Status
                  </label>
                  <select
                    id="glob-def-status"
                    value={secSettings.defaultInviteStatus || ACCOUNT_STATUSES.ACTIVE}
                    onChange={(e) =>
                      setSecSettings((s) => ({ ...s, defaultInviteStatus: e.target.value }))
                    }
                    className={adminInputCls}
                  >
                    <option value={ACCOUNT_STATUSES.ACTIVE}>Active</option>
                    <option value={ACCOUNT_STATUSES.PENDING}>Pending</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end border-t border-line pt-4">
                <button
                  type="submit"
                  disabled={secSettingsBusy}
                  className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {secSettingsBusy ? 'Saving...' : 'Save Security Policies'}
                </button>
              </div>
            </form>
          )}

          {canExportBackup && data.backupSummary && (
            <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas text-accent-text">
                    <DatabaseIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-[17px] font-bold text-foreground">
                      Full Database Snapshot ({totalBackupRecords} Records)
                    </h3>
                    <p className="mt-0.5 text-[13px] text-secondary">
                      Export a complete JSON archive of site settings, projects, services, team, blogs, client inquiries, and media metadata. Password hashes and 2FA secrets are excluded.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={backupBusy || !isSuperAdmin}
                  onClick={handleDownloadBackup}
                  className="shrink-0 min-h-[42px] rounded-[10px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {backupBusy ? 'Preparing Backup...' : 'Download JSON Backup ↓'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.entries(data.backupSummary).map(([key, count]) => (
                  <div key={key} className="rounded-[11px] border border-line bg-canvas/60 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </p>
                    <p className="mt-1.5 font-display text-2xl font-extrabold text-foreground tabular-nums">
                      {count}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Basic Team Member Profile Modal (CO_FOUNDER & SUPER_ADMIN on TEAM_MEMBER rows) */}
      {editProfileTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-member-profile-title"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/82 p-4 backdrop-blur-md"
            onClick={() => setEditProfileTarget(null)}
          >
            <form
              onSubmit={handleSaveTeamMemberProfile}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_32px_90px_rgba(0,0,0,0.6)]"
            >
              <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <h3 id="edit-member-profile-title" className="font-display text-[17px] font-bold text-foreground">
                    Edit Team Member Profile
                  </h3>
                  <p className="mt-0.5 text-[12px] text-secondary">
                    Basic profile details only. Email, password, role, and status cannot be changed here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditProfileTarget(null)}
                  aria-label="Close modal"
                  className="grid h-8 w-8 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <label htmlFor="tm-edit-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Full Name *
                  </label>
                  <input
                    id="tm-edit-name"
                    type="text"
                    required
                    minLength={2}
                    value={editProfileForm.fullName}
                    onChange={(e) => setEditProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                    className={adminInputCls}
                  />
                </div>
                <div>
                  <label htmlFor="tm-edit-avatar" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Profile Photo URL (Optional)
                  </label>
                  <input
                    id="tm-edit-avatar"
                    type="url"
                    value={editProfileForm.profileImage}
                    onChange={(e) => setEditProfileForm((p) => ({ ...p, profileImage: e.target.value }))}
                    placeholder="https://..."
                    className={adminInputCls}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-line bg-canvas/40 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setEditProfileTarget(null)}
                  className="min-h-[38px] rounded-[9px] border border-line-strong px-4 text-[13px] font-medium text-secondary hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editProfileBusy}
                  className="min-h-[38px] rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {editProfileBusy ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Dashboard Account?"
        description={
          deleteTarget
            ? `Permanently delete dashboard access for "${deleteTarget.fullName}" (${deleteTarget.email})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Account"
        tone="danger"
        busy={deletingUser}
        onConfirm={handleConfirmDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
