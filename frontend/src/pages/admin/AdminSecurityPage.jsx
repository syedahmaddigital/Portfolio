import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { updateAdminPassword } from '../../api.js'
import { adminSecurityApi } from '../../services/adminCmsApi.js'
import { ADMIN_TOKEN_KEY, adminInputCls, formatAdminDate } from './adminUtils.js'
import { ConfirmDialog } from './projects/ProjectModals.jsx'

const ROLE_CARDS = [
  {
    role: 'super_admin',
    label: 'Super Admin',
    badge: 'Full Access',
    badgeCls: 'border-brand/40 bg-brand/12 text-accent-text',
    summary: 'Unrestricted agency owner control across content, users, security, and backups.',
    permissions: [
      'Manage Projects, Services, Team & Blogs',
      'Website Settings, Maintenance & Legal Pages',
      'User Roles, 2FA Controls & Database Backups',
    ],
  },
  {
    role: 'editor',
    label: 'Editor',
    badge: 'Content & CRM',
    badgeCls: 'border-indigo-400/40 bg-indigo-500/12 text-indigo-300 [html[data-theme="light"]_&]:text-indigo-800',
    summary: 'Create, edit, and publish website content and handle client inquiries.',
    permissions: [
      'Publish Projects, Services, Team & Blogs',
      'Edit Homepage Copy & Upload Media Library',
      'No access to Role Management or Backups',
    ],
  },
  {
    role: 'viewer',
    label: 'Viewer',
    badge: 'Read-Only',
    badgeCls: 'border-line-strong bg-canvas text-secondary',
    summary: 'Inspect analytics, portfolio, client inquiries, and activity logs safely.',
    permissions: [
      'View Dashboard KPIs & Recent Activity',
      'Read Client Inquiries & Published Content',
      'Cannot modify, publish, or delete data',
    ],
  },
]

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
  const [activeTab, setActiveTab] = useState('account') // 'account' | 'history' | 'roles' | 'backups'
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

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

  // Logout all devices
  const [logoutBusy, setLogoutBusy] = useState(false)

  // Login history filter
  const [historyFilter, setHistoryFilter] = useState('all') // 'all' | 'success' | 'failed'

  // New Admin User (RBAC)
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'editor' })
  const [showNewUserPwd, setShowNewUserPwd] = useState(false)
  const [userBusy, setUserBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deletingUser, setDeletingUser] = useState(false)

  // Backup Download
  const [backupBusy, setBackupBusy] = useState(false)

  const loadSecurity = useCallback(async () => {
    if (!token) return
    try {
      const res = await adminSecurityApi.getOverview(token)
      setData(res)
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
        if (active) setData(res)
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
      notify('ok', 'Two-Factor Authentication enabled! Save your backup codes now.')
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
      setNewUser({ name: '', email: '', password: '', role: 'editor' })
      await loadSecurity()
      notify('ok', 'New admin user added.')
    } catch (err) {
      notify('error', err.message || 'Could not create admin user.')
    } finally {
      setUserBusy(false)
    }
  }

  const handleUpdateUser = async (userId, patch) => {
    try {
      await adminSecurityApi.updateUser(token, userId, patch)
      await loadSecurity()
      notify('ok', 'User permissions updated.')
    } catch (err) {
      notify('error', err.message || 'Could not update user.')
    }
  }

  const handleConfirmDeleteUser = async () => {
    if (!deleteTarget || deletingUser) return
    setDeletingUser(true)
    try {
      await adminSecurityApi.deleteUser(token, deleteTarget.id)
      setDeleteTarget(null)
      await loadSecurity()
      notify('ok', `Removed admin access for ${deleteTarget.email}.`)
    } catch (err) {
      notify('error', err.message || 'Could not remove user.')
    } finally {
      setDeletingUser(false)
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

  const roleCounts = useMemo(() => {
    const map = { super_admin: 0, editor: 0, viewer: 0 }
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
  const isSuperAdmin = currentAdmin?.role === 'super_admin'
  const strength = passwordStrength(pwdForm.newPassword)

  const TABS = [
    { id: 'account', label: 'Password & 2FA', icon: <LockIcon /> },
    { id: 'history', label: 'Login History', count: data.loginHistory?.length || 0, icon: <ClockIcon /> },
    { id: 'roles', label: 'Roles & Users', count: data.admins?.length || 0, icon: <UsersIcon /> },
    { id: 'backups', label: 'Database Backups', icon: <DatabaseIcon /> },
  ]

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
                Manage Two-Factor Authentication, active sessions, audit logs, role permissions, and full database backups.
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

            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/35 bg-brand/10 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-wider text-accent-text">
              {currentAdmin?.role?.replace('_', ' ') || 'Super Admin'}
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
          const active = activeTab === tab.id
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

      {/* TAB 1: PASSWORD, 2FA & SESSIONS */}
      {activeTab === 'account' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Change Password */}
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
                    Rotating your password immediately signs out all other active devices.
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

          {/* Two-Factor Authentication */}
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
                      Protect sign-in with Google Authenticator, Authy, or 1Password (TOTP).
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
                    Store these somewhere safe. Each code works once if you lose access to your authenticator app.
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

          {/* Logout All Devices */}
          <div className="flex flex-col justify-between gap-4 rounded-[14px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6 lg:col-span-12">
            <div>
              <h3 className="font-display text-[16.5px] font-bold text-foreground">
                Active Sessions &amp; Device Revocation
              </h3>
              <p className="mt-0.5 text-[13px] text-secondary">
                Sign out old sessions across all browsers and phones instantly (Session generation #{currentAdmin?.tokenVersion || 0}).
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

      {/* TAB 2: LOGIN HISTORY */}
      {activeTab === 'history' && (
        <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/35 px-5 py-4">
            <div>
              <h3 className="font-display text-[16.5px] font-bold text-foreground">Sign-In Audit Log</h3>
              <p className="mt-0.5 text-[12.5px] text-secondary">
                Tracks successful logins, failed password attempts, 2FA failures, and password resets.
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
                    <th className="px-5 py-3">IP Address</th>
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
                      <td className="px-5 py-3.5">
                        <span className="rounded border border-line bg-canvas px-2 py-0.5 font-mono text-[11.5px] text-secondary">
                          {item.ip || '—'}
                        </span>
                      </td>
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
      )}

      {/* TAB 3: ROLES & USERS (MODERN RBAC ACCESS DIRECTORY) */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          {/* Role Permission Matrix */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {ROLE_CARDS.map((card) => {
              const count = roleCounts[card.role] || 0
              return (
                <div
                  key={card.role}
                  className="flex flex-col justify-between rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-line-strong"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-[16px] font-bold text-foreground">
                        {card.label}
                      </h3>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${card.badgeCls}`}>
                        {card.badge}
                      </span>
                    </div>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-secondary">
                      {card.summary}
                    </p>
                    <ul className="mt-3.5 space-y-2 border-t border-line pt-3.5">
                      {card.permissions.map((perm) => (
                        <li key={perm} className="flex items-start gap-2 text-[12.5px] text-foreground/90">
                          <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" />
                          <span>{perm}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-4 border-t border-line pt-3 text-[11.5px] font-semibold text-secondary">
                    {count} {count === 1 ? 'assigned member' : 'assigned members'}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Admin Users Directory */}
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/35 px-5 py-4">
              <div>
                <h3 className="font-display text-[16.5px] font-bold text-foreground">
                  Admin Users Directory
                </h3>
                <p className="mt-0.5 text-[12.5px] text-secondary">
                  Control who can sign in to the dashboard and what level of access they hold.
                </p>
              </div>
              <span className="rounded-md border border-line bg-canvas px-2.5 py-1 text-[12px] font-semibold text-secondary tabular-nums">
                {(data.admins || []).length} total
              </span>
            </div>

            <ul className="divide-y divide-line">
              {(data.admins || []).map((u) => {
                const isSelf = u.id === currentAdmin?.id
                return (
                  <li
                    key={u.id}
                    className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        aria-hidden="true"
                        className="grid h-10 w-10 shrink-0 place-content-center rounded-[10px] border border-brand/30 bg-brand/10 font-display text-[13px] font-extrabold text-accent-text"
                      >
                        {getInitials(u.name, u.email)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-display text-[14.5px] font-bold text-foreground">
                            {u.name}
                          </p>
                          {isSelf && (
                            <span className="rounded-full border border-brand/35 bg-brand/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-text">
                              You
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                              u.active
                                ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                                : 'border-rose-400/35 bg-rose-500/10 text-rose-300'
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${u.active ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                            {u.active ? 'Active' : 'Disabled'}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                              u.twoFactorEnabled
                                ? 'border-sky-400/35 bg-sky-500/10 text-sky-300 [html[data-theme="light"]_&]:text-sky-800'
                                : 'border-line bg-canvas text-secondary'
                            }`}
                          >
                            2FA: {u.twoFactorEnabled ? 'On' : 'Off'}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] text-secondary">
                          {u.email} · Last login {formatAdminDate(u.lastLoginAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <select
                        aria-label={`Role for ${u.email}`}
                        disabled={!isSuperAdmin || isSelf}
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                        className="h-[36px] rounded-[8px] border border-line-strong bg-canvas px-3 text-[12.5px] font-semibold text-foreground outline-none focus:border-brand disabled:opacity-60"
                      >
                        <option value="super_admin">Super Admin</option>
                        <option value="editor">Editor</option>
                        <option value="viewer">Viewer</option>
                      </select>

                      {isSuperAdmin && !isSelf && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateUser(u.id, { active: !u.active })}
                            className="h-[36px] rounded-[8px] border border-line-strong bg-canvas px-3 text-[12px] font-semibold text-foreground hover:border-brand"
                          >
                            {u.active ? 'Disable' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="h-[36px] rounded-[8px] border border-rose-400/40 px-3 text-[12px] font-semibold text-rose-400 hover:bg-rose-500/10"
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>

          {/* Add New Admin User Card */}
          {isSuperAdmin && (
            <form
              onSubmit={handleCreateUser}
              className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6"
            >
              <div>
                <h3 className="font-display text-[16.5px] font-bold text-foreground">
                  Add Team Admin Account
                </h3>
                <p className="mt-0.5 text-[12.5px] text-secondary">
                  Create a dedicated login with scoped Editor or Viewer permissions instead of sharing your main password.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-admin-name" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Full Name
                  </label>
                  <input
                    id="new-admin-name"
                    type="text"
                    required
                    placeholder="e.g. Ali Raza"
                    value={newUser.name}
                    onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <label htmlFor="new-admin-email" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Email Address
                  </label>
                  <input
                    id="new-admin-email"
                    type="email"
                    required
                    placeholder="team@syedahmad.site"
                    value={newUser.email}
                    onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="new-admin-pwd" className="text-[12.5px] font-medium text-foreground">
                      Temporary Password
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

                <div>
                  <label htmlFor="new-admin-role" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Permission Role
                  </label>
                  <select
                    id="new-admin-role"
                    value={newUser.role}
                    onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                    className={adminInputCls}
                  >
                    <option value="editor">Editor (Content &amp; CRM)</option>
                    <option value="viewer">Viewer (Read-Only)</option>
                    <option value="super_admin">Super Admin (Full Control)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={userBusy}
                  className="min-h-[40px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {userBusy ? 'Creating Account...' : '+ Add Admin User'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 4: DATABASE BACKUPS */}
      {activeTab === 'backups' && (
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
                  Export a clean JSON archive of your site settings, projects, services, team, blogs, client inquiries, and media library. Password hashes &amp; 2FA secrets are automatically excluded.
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
            {Object.entries(data.backupSummary || {}).map(([key, count]) => (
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Admin User?"
        description={
          deleteTarget
            ? `Permanently revoke dashboard access for "${deleteTarget.name}" (${deleteTarget.email})?`
            : ''
        }
        confirmLabel="Remove Access"
        tone="danger"
        busy={deletingUser}
        onConfirm={handleConfirmDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
