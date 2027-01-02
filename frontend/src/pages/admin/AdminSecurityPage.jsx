import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { updateAdminPassword, updateOwnAdminProfile } from '../../api.js'
import { ROLES, getRoleLabel } from '../../config/rbac.js'
import { adminSecurityApi } from '../../services/adminCmsApi.js'
import { ADMIN_TOKEN_KEY, adminInputCls } from './adminUtils.js'
import { PERMISSIONS, usePermissions } from './permissions/index.js'
import {
  ActiveSessionsTab,
  ActivityLogsTab,
  LoginHistoryTab,
} from './security/AuditAndSessionsTabs.jsx'
import DatabaseTab from './security/DatabaseTab.jsx'
import InvitationsTab from './security/InvitationsTab.jsx'
import {
  ActivityIcon,
  ClockIcon,
  DatabaseIcon,
  KeyIcon,
  LockIcon,
  MailSendIcon,
  MonitorIcon,
  ShieldIcon,
  UserIcon,
  UsersIcon,
} from './security/SecurityIcons.jsx'
import UsersAndRolesTab, { InviteUserModal } from './security/UsersAndRolesTab.jsx'
import {
  ROLE_BADGE_STYLES,
  getInitials,
  passwordStrength,
} from './security/securityHelpers.js'

export default function AdminSecurityPage() {
  const { token, setSessionToken, clearSession, refreshData, refreshVersion, notify } =
    useOutletContext()
  const { can } = usePermissions()
  const [searchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab') || ''
  const [activeTab, setActiveTab] = useState(() => requestedTab || 'account')
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

  // Tab 1: My Account (Profile + Change Password)
  const [profileForm, setProfileForm] = useState({ fullName: '', profileImage: '' })
  const [profileBusy, setProfileBusy] = useState(false)
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [pwdBusy, setPwdBusy] = useState(false)

  // Tab 2 & 3: Invite Modal & Manual Link Fallback
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteBusy, setInviteBusy] = useState(false)
  const [lastGeneratedLink, setLastGeneratedLink] = useState(null)

  // Tab 5: Two-Step Verification (2FA)
  const [setupData, setSetupData] = useState(null)
  const [totpCode, setTotpCode] = useState('')
  const [backupCodes, setBackupCodes] = useState([])
  const [copiedSecret, setCopiedSecret] = useState(false)
  const [disablePwd, setDisablePwd] = useState('')
  const [twoFaBusy, setTwoFaBusy] = useState(false)

  // Tab 6: Active Sessions
  const [logoutBusy, setLogoutBusy] = useState(false)

  // Tab 7: Database Health, Global Security Settings & Backups
  const [healthResult, setHealthResult] = useState(null)
  const [healthBusy, setHealthBusy] = useState(false)
  const [secSettings, setSecSettings] = useState(null)
  const [secSettingsBusy, setSecSettingsBusy] = useState(false)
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
  }, [token, refreshVersion, activeTab, notify])

  // Auto-sync live status on browser tab focus, cross-tab activation broadcast,
  // and every 10s while pending invitations/users exist so remote acceptances appear automatically.
  const hasPendingRecords = useMemo(() => {
    const pendingUsers = (data?.admins || []).some((u) => u.accountStatus === 'Pending')
    const pendingInvs = (data?.invitations || []).some((i) => i.status === 'Pending')
    return pendingUsers || pendingInvs
  }, [data?.admins, data?.invitations])

  useEffect(() => {
    if (!token) return undefined

    const silentRefresh = () => {
      if (document.visibilityState === 'hidden') return
      adminSecurityApi
        .getOverview(token)
        .then((res) => {
          setData(res)
          if (res.securitySettings) setSecSettings(res.securitySettings)
        })
        .catch(() => {})
    }

    const onStorage = (e) => {
      if (e.key === 'sa-security-sync') silentRefresh()
    }

    window.addEventListener('focus', silentRefresh)
    window.addEventListener('sa-security-sync', silentRefresh)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', silentRefresh)

    let pollId = null
    if (hasPendingRecords && (activeTab === 'users' || activeTab === 'invitations')) {
      pollId = window.setInterval(silentRefresh, 10_000)
    }

    return () => {
      window.removeEventListener('focus', silentRefresh)
      window.removeEventListener('sa-security-sync', silentRefresh)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', silentRefresh)
      if (pollId) window.clearInterval(pollId)
    }
  }, [token, hasPendingRecords, activeTab])

  // My Account Handlers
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

  // Invitations & User Governance Handlers
  const handleSendInvitation = async (payload) => {
    if (!token || inviteBusy) return false
    setInviteBusy(true)
    try {
      const res = await adminSecurityApi.sendInvitation(token, payload)
      setInviteOpen(false)
      if (res.mode === 'role_updated') {
        await loadSecurity()
        notify('ok', res.deliveryMessage || 'Existing user role updated and notification sent.')
        return true
      }
      if (res.inviteUrl) {
        setLastGeneratedLink({ email: res.invitation?.email || payload.email, url: res.inviteUrl })
        setActiveTab('invitations')
      }
      await loadSecurity()
      notify('ok', res.deliveryMessage || 'Invitation sent successfully.')
      return true
    } catch (err) {
      notify('error', err.message || 'Could not send invitation.')
      return false
    } finally {
      setInviteBusy(false)
    }
  }

  const handleResendInvitation = async (invitationId) => {
    try {
      const res = await adminSecurityApi.resendInvitation(token, invitationId)
      if (res.inviteUrl) {
        setLastGeneratedLink({ email: res.invitation?.email || '', url: res.inviteUrl })
      }
      await loadSecurity()
      notify('ok', res.deliveryMessage || 'Invitation resent.')
      return true
    } catch (err) {
      notify('error', err.message || 'Could not resend invitation.')
      return false
    }
  }

  const handleRevokeInvitation = async (invitationId) => {
    try {
      await adminSecurityApi.revokeInvitation(token, invitationId)
      await loadSecurity()
      notify('ok', 'Invitation revoked.')
      return true
    } catch (err) {
      notify('error', err.message || 'Could not revoke invitation.')
      return false
    }
  }

  const handleUpdateUser = async (userId, patch) => {
    try {
      await adminSecurityApi.updateUser(token, userId, patch)
      await loadSecurity()
      notify('ok', 'Dashboard user updated.')
      return true
    } catch (err) {
      notify('error', err.message || 'Could not update user.')
      return false
    }
  }

  const handleUpdateTeamMemberProfile = async (userId, patch) => {
    try {
      await adminSecurityApi.updateTeamMemberProfile(token, userId, patch)
      await loadSecurity()
      notify('ok', 'Team Member profile updated.')
      return true
    } catch (err) {
      notify('error', err.message || 'Could not update Team Member profile.')
      return false
    }
  }

  const handleSendPasswordReset = async (user) => {
    try {
      const res = await adminSecurityApi.sendUserPasswordReset(token, user.id)
      await loadSecurity()
      notify('ok', res.message || `Password reset link initiated for ${user.email}.`)
    } catch (err) {
      notify('error', err.message || 'Could not send password reset link.')
    }
  }

  const handleRevokeUserSessions = async (user) => {
    try {
      const res = await adminSecurityApi.revokeUserSessions(token, user.id)
      await loadSecurity()
      notify('ok', res.message || `Revoked active sessions for ${user.email}.`)
    } catch (err) {
      notify('error', err.message || 'Could not revoke user sessions.')
    }
  }

  const handleDeleteUser = async (user) => {
    try {
      await adminSecurityApi.deleteUser(token, user.id)
      await loadSecurity()
      notify('ok', `Removed dashboard account for ${user.email}.`)
      return true
    } catch (err) {
      notify('error', err.message || 'Could not remove dashboard user.')
      return false
    }
  }

  // 2FA Handlers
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
      notify('ok', 'Two-Step Verification enabled! Save your recovery codes now.')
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
      notify('ok', 'Two-Step Verification disabled.')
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

  // Own Sessions Handler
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

  // Database Health, Policies & Backups Handlers
  const handleRunDbHealthCheck = async () => {
    if (!token || healthBusy) return
    setHealthBusy(true)
    try {
      const res = await adminSecurityApi.runDbHealthCheck(token)
      setHealthResult(res.health || null)
      await loadSecurity()
      notify('ok', `Database health check passed (${res.health?.latencyMs ?? 0} ms).`)
    } catch (err) {
      notify('error', err.message || 'Database health check could not be completed.')
    } finally {
      setHealthBusy(false)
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
  const canViewUsers = can(PERMISSIONS.USERS_READ) || can(PERMISSIONS.USERS_READ_LIMITED)
  const canViewInvitations = can(PERMISSIONS.INVITATIONS_MANAGE)
  const canViewHistory = can(PERMISSIONS.SECURITY_AUDIT_LOGS) || can(PERMISSIONS.SECURITY_OWN_HISTORY)
  const canViewDatabase =
    can(PERMISSIONS.DB_STATUS) ||
    can(PERMISSIONS.DB_HEALTH_CHECK) ||
    can(PERMISSIONS.SECURITY_MANAGE_GLOBAL) ||
    can(PERMISSIONS.BACKUPS_EXPORT)

  const isOwnAuditScope = data.auditScope === 'own'
  const strength = passwordStrength(pwdForm.newPassword)

  // Exact 8 Security Tabs organized cleanly inside the existing Security page
  const TABS = [
    { id: 'account', label: 'My Account', icon: <UserIcon />, visible: true },
    {
      id: 'users',
      label: 'Users & Roles',
      count: data.admins?.length || 0,
      icon: <UsersIcon />,
      visible: canViewUsers,
    },
    {
      id: 'invitations',
      label: 'Invitations',
      count: data.invitations?.length || 0,
      icon: <MailSendIcon />,
      visible: canViewInvitations,
    },
    {
      id: 'history',
      label: 'Login History',
      count: data.loginHistory?.length || 0,
      icon: <ClockIcon />,
      visible: canViewHistory,
    },
    { id: 'twofa', label: 'Two-Step Verification', icon: <KeyIcon />, visible: true },
    { id: 'sessions', label: 'Active Sessions', icon: <MonitorIcon />, visible: true },
    { id: 'database', label: 'Database', icon: <DatabaseIcon />, visible: canViewDatabase },
    {
      id: 'activity',
      label: 'Activity Logs',
      count: data.activityLogs?.length || 0,
      icon: <ActivityIcon />,
      visible: canViewHistory,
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
                Security &amp; Access Control
              </h2>
              <p className="mt-0.5 text-[13.5px] text-secondary">
                Manage your account, dashboard roles, invitations, sign-in audits, two-step verification, sessions, and database health.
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
              <span>2FA: {currentAdmin?.twoFactorEnabled ? 'Enabled' : 'Off'}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-semibold uppercase tracking-wider ${
                ROLE_BADGE_STYLES[role] || ROLE_BADGE_STYLES[ROLES.TEAM_MEMBER]
              }`}
            >
              {getRoleLabel(role)}
            </span>
          </div>
        </div>
      </section>

      {/* 8-Tab Responsive Navigation Strip */}
      <div
        role="tablist"
        aria-label="Security sections"
        className="admin-scroll flex gap-1.5 overflow-x-auto rounded-[12px] border border-line bg-surface/80 p-1.5 lg:flex-wrap"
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
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-all duration-150 ${
                active
                  ? 'bg-[#22D3EE]/[0.12] text-foreground ring-1 ring-[#22D3EE]/30 [html[data-theme="light"]_&]:bg-[#08647C]/[0.10] [html[data-theme="light"]_&]:ring-[#08647C]/25'
                  : 'text-secondary hover:bg-canvas-subtle hover:text-foreground'
              }`}
            >
              <span className={active ? 'text-accent-text' : 'text-secondary'}>{tab.icon}</span>
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                    active
                      ? 'bg-[#22D3EE]/15 text-accent-text'
                      : 'bg-canvas-subtle text-secondary'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* 1. MY ACCOUNT TAB */}
      {effectiveTab === 'account' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleOwnProfileSave}
            className="flex flex-col justify-between space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-6"
          >
            <div className="space-y-4">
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
                <div className="min-w-0">
                  <h3 className="font-display text-[16.5px] font-bold text-foreground">
                    Profile Information
                  </h3>
                  <p className="truncate text-[12.5px] text-secondary">
                    {currentAdmin?.email} · {getRoleLabel(role)}
                  </p>
                </div>
              </div>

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

            <div className="pt-2">
              <button
                type="submit"
                disabled={profileBusy}
                className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {profileBusy ? 'Saving...' : 'Save Profile'}
              </button>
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
                  <h3 className="font-display text-[16.5px] font-bold text-foreground">
                    Change Password
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-secondary">
                    Updates your own password and automatically signs out all other active sessions.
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
        </div>
      )}

      {/* 2. USERS & ROLES TAB */}
      {effectiveTab === 'users' && canViewUsers && (
        <UsersAndRolesTab
          currentAdmin={currentAdmin}
          admins={data.admins || []}
          directoryScope={data.directoryScope}
          onOpenInvite={() => setInviteOpen(true)}
          onUpdateUser={handleUpdateUser}
          onUpdateTeamMemberProfile={handleUpdateTeamMemberProfile}
          onResendInvitation={handleResendInvitation}
          onRevokeInvitation={handleRevokeInvitation}
          onSendPasswordReset={handleSendPasswordReset}
          onRevokeUserSessions={handleRevokeUserSessions}
          onDeleteUser={handleDeleteUser}
        />
      )}

      {/* 3. INVITATIONS TAB (SUPER_ADMIN ONLY) */}
      {effectiveTab === 'invitations' && canViewInvitations && (
        <InvitationsTab
          invitations={data.invitations || []}
          lastGeneratedLink={lastGeneratedLink}
          onClearGeneratedLink={() => setLastGeneratedLink(null)}
          onOpenInvite={() => setInviteOpen(true)}
          onResend={handleResendInvitation}
          onRevoke={handleRevokeInvitation}
        />
      )}

      {/* 4. LOGIN HISTORY TAB */}
      {effectiveTab === 'history' && canViewHistory && (
        <LoginHistoryTab
          loginHistory={data.loginHistory || []}
          isOwnAuditScope={isOwnAuditScope}
        />
      )}

      {/* 5. TWO-STEP VERIFICATION TAB */}
      {effectiveTab === 'twofa' && (
        <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas text-accent-text">
                <KeyIcon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-[17px] font-bold text-foreground">
                  Two-Step Verification (TOTP Authenticator)
                </h3>
                <p className="mt-0.5 text-[13px] text-secondary">
                  Protect your personal dashboard account with Google Authenticator, Authy, or 1Password. Recovery codes are never visible to other users.
                </p>
              </div>
            </div>

            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                currentAdmin?.twoFactorEnabled
                  ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                  : 'border-line bg-canvas text-secondary'
              }`}
            >
              {currentAdmin?.twoFactorEnabled ? 'Enabled' : 'Not Enabled'}
            </span>
          </div>

          {backupCodes.length > 0 && (
            <div className="space-y-2 rounded-[11px] border border-emerald-400/35 bg-emerald-500/10 p-4">
              <p className="text-[13px] font-bold text-emerald-300 [html[data-theme='light']_&]:text-emerald-900">
                Save Your One-Time Recovery Codes
              </p>
              <p className="text-[12px] text-secondary">
                Store these codes safely now. Each code can be used once if you lose access to your authenticator app.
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
                <div className="flex max-w-sm gap-2">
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
            <div className="space-y-4">
              <div className="rounded-[11px] border border-line bg-canvas/60 p-4 text-[13px] text-secondary">
                Enabling Two-Step Verification requires a 6-digit authenticator code each time someone signs into your account.
              </div>
              <button
                type="button"
                onClick={handleStart2FA}
                disabled={twoFaBusy}
                className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {twoFaBusy ? 'Generating Secret...' : 'Set Up Two-Step Verification'}
              </button>
            </div>
          )}

          {currentAdmin?.twoFactorEnabled && (
            <form onSubmit={handleDisable2FA} className="max-w-md space-y-2.5 border-t border-line pt-4">
              <label htmlFor="sec-disable-2fa" className="block text-[12.5px] font-medium text-secondary">
                Enter your current password to disable Two-Step Verification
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
      )}

      {/* 6. ACTIVE SESSIONS TAB */}
      {effectiveTab === 'sessions' && (
        <ActiveSessionsTab
          currentAdmin={currentAdmin}
          admins={data.admins || []}
          logoutBusy={logoutBusy}
          onLogoutAll={handleLogoutAll}
          onRevokeUserSessions={handleRevokeUserSessions}
        />
      )}

      {/* 7. DATABASE TAB (SUPER_ADMIN & CO_FOUNDER) */}
      {effectiveTab === 'database' && canViewDatabase && (
        <DatabaseTab
          dbStatus={data.dbStatus}
          healthResult={healthResult}
          healthBusy={healthBusy}
          onRetryHealthCheck={handleRunDbHealthCheck}
          secSettings={secSettings}
          setSecSettings={setSecSettings}
          secSettingsBusy={secSettingsBusy}
          onSaveGlobalSettings={handleSaveGlobalSettings}
          backupSummary={data.backupSummary}
          totalBackupRecords={totalBackupRecords}
          backupBusy={backupBusy}
          onDownloadBackup={handleDownloadBackup}
        />
      )}

      {/* 8. ACTIVITY LOGS TAB */}
      {effectiveTab === 'activity' && canViewHistory && (
        <ActivityLogsTab
          activityLogs={data.activityLogs || []}
          isOwnAuditScope={isOwnAuditScope}
        />
      )}

      {/* Shared Invite User Modal (SUPER_ADMIN ONLY) */}
      {can(PERMISSIONS.USERS_INVITE) && (
        <InviteUserModal
          open={inviteOpen}
          busy={inviteBusy}
          onSubmit={handleSendInvitation}
          onClose={() => setInviteOpen(false)}
        />
      )}
    </div>
  )
}
