import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { updateAdminPassword } from '../../api.js'
import { adminSecurityApi } from '../../services/adminCmsApi.js'
import { ADMIN_TOKEN_KEY, adminInputCls, formatAdminDate } from './adminUtils.js'

const ROLE_MATRIX = [
  {
    role: 'super_admin',
    label: 'Super Admin',
    desc: 'Full control: content, settings, 2FA, user roles, sessions, and database backups.',
  },
  {
    role: 'editor',
    label: 'Editor',
    desc: 'Can create and publish projects, services, team, blogs, homepage copy, and media.',
  },
  {
    role: 'viewer',
    label: 'Viewer',
    desc: 'Read-only access to dashboard metrics, inquiries, portfolio, and reports.',
  },
]

function historyStatusBadge(status) {
  switch (status) {
    case 'success':
      return 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    case 'failed':
    case '2fa_failed':
      return 'border-rose-400/40 bg-rose-500/12 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
    default:
      return 'border-amber-400/40 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
  }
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
  const [setupData, setSetupData] = useState(null) // { secret, otpauthUri }
  const [totpCode, setTotpCode] = useState('')
  const [backupCodes, setBackupCodes] = useState([])
  const [disablePwd, setDisablePwd] = useState('')
  const [twoFaBusy, setTwoFaBusy] = useState(false)

  // Logout all devices
  const [logoutBusy, setLogoutBusy] = useState(false)

  // New Admin User (RBAC)
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'editor' })
  const [userBusy, setUserBusy] = useState(false)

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

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Remove admin access for ${user.email}?`)) return
    try {
      await adminSecurityApi.deleteUser(token, user.id)
      await loadSecurity()
      notify('ok', `Removed ${user.email}.`)
    } catch (err) {
      notify('error', err.message || 'Could not remove user.')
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

  const TABS = [
    { id: 'account', label: 'Password, 2FA & Sessions' },
    { id: 'history', label: `Login History (${data.loginHistory?.length || 0})` },
    { id: 'roles', label: `Roles & Users (${data.admins?.length || 0})` },
    { id: 'backups', label: 'Database Backups' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-secondary">
          Protect your agency console with Two-Factor Authentication, active session controls, login audits, role permissions, and database backups.
        </p>
        <span className="rounded-md border border-line px-2.5 py-1 text-[12px] font-semibold text-accent-text uppercase">
          Role: {currentAdmin?.role?.replace('_', ' ') || 'Super Admin'}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-brand text-navy'
                : 'border border-line bg-surface text-secondary hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PASSWORD, 2FA & SESSIONS */}
      {activeTab === 'account' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Change Password */}
          <form
            onSubmit={handlePasswordChange}
            className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-6"
          >
            <div>
              <h2 className="font-display text-[17px] font-bold text-foreground">Change Password</h2>
              <p className="mt-0.5 text-[13px] text-secondary">
                Updating your password automatically signs out all other active devices.
              </p>
            </div>

            <div>
              <label htmlFor="sec-pwd-cur" className="mb-1 block text-[13px] font-medium text-foreground">
                Current Password
              </label>
              <input
                id="sec-pwd-cur"
                type="password"
                required
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                className={adminInputCls}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sec-pwd-new" className="mb-1 block text-[13px] font-medium text-foreground">
                  New Password (8+ chars)
                </label>
                <input
                  id="sec-pwd-new"
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className={adminInputCls}
                />
              </div>
              <div>
                <label htmlFor="sec-pwd-conf" className="mb-1 block text-[13px] font-medium text-foreground">
                  Confirm New Password
                </label>
                <input
                  id="sec-pwd-conf"
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  className={adminInputCls}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={pwdBusy}
              className="min-h-[42px] rounded-[10px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {pwdBusy ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          {/* Two-Factor Authentication */}
          <div className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-bold text-foreground">
                  Two-Factor Authentication (2FA)
                </h2>
                <p className="mt-0.5 text-[13px] text-secondary">
                  Use Google Authenticator, Authy, or 1Password for 6-digit login verification.
                </p>
              </div>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11.5px] font-bold uppercase ${
                  currentAdmin?.twoFactorEnabled
                    ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                    : 'border-line bg-canvas text-secondary'
                }`}
              >
                {currentAdmin?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>

            {backupCodes.length > 0 && (
              <div className="space-y-2 rounded-[12px] border border-emerald-400/40 bg-emerald-500/10 p-4">
                <p className="text-[13px] font-semibold text-emerald-300 [html[data-theme='light']_&]:text-emerald-900">
                  Save Your One-Time Backup Codes
                </p>
                <p className="text-[12px] text-secondary">
                  Store these securely — each code can be used once if you lose access to your authenticator app.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[13px] font-semibold text-foreground sm:grid-cols-3">
                  {backupCodes.map((c) => (
                    <span key={c} className="rounded bg-canvas px-2.5 py-1.5 text-center">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!currentAdmin?.twoFactorEnabled && !setupData && (
              <button
                type="button"
                onClick={handleStart2FA}
                disabled={twoFaBusy}
                className="min-h-[42px] rounded-[10px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {twoFaBusy ? 'Generating Secret...' : 'Enable Two-Factor Authentication'}
              </button>
            )}

            {setupData && (
              <form onSubmit={handleVerifyEnable2FA} className="space-y-3 rounded-[12px] border border-line bg-canvas/60 p-4">
                <p className="text-[13px] text-foreground">
                  1. Open Google Authenticator or Authy and add an account using this setup key:
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-line-strong bg-surface px-3 py-2 font-mono text-[13.5px] font-bold tracking-wider text-accent-text">
                  <span className="break-all">{setupData.secret}</span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(setupData.secret)}
                    className="rounded border border-line px-2 py-1 font-sans text-[11.5px] font-semibold text-foreground"
                  >
                    Copy Key
                  </button>
                </div>
                <p className="text-[12px] text-secondary break-all">
                  URI: <code>{setupData.otpauthUri}</code>
                </p>
                <div>
                  <label htmlFor="sec-totp-code" className="mb-1 block text-[13px] font-medium text-foreground">
                    2. Enter 6-Digit Code from Your App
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
                      placeholder="123456"
                      className={adminInputCls}
                    />
                    <button
                      type="submit"
                      disabled={twoFaBusy || totpCode.length < 6}
                      className="shrink-0 rounded-[10px] bg-brand px-4 text-[13px] font-semibold text-navy disabled:opacity-55"
                    >
                      Verify &amp; Enable
                    </button>
                  </div>
                </div>
              </form>
            )}

            {currentAdmin?.twoFactorEnabled && (
              <form onSubmit={handleDisable2FA} className="space-y-2.5 border-t border-line pt-4">
                <label htmlFor="sec-disable-2fa" className="block text-[12.5px] font-medium text-secondary">
                  Confirm current password to disable 2FA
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
                    className="shrink-0 rounded-[10px] border border-rose-400/40 px-4 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10"
                  >
                    Disable 2FA
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Logout All Devices */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-12">
            <div>
              <h2 className="font-display text-[17px] font-bold text-foreground">
                Active Sessions &amp; Logout All Devices
              </h2>
              <p className="mt-0.5 text-[13px] text-secondary">
                Instantly invalidate all previously issued admin sessions across laptops and phones (Session generation #{currentAdmin?.tokenVersion || 0}).
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => handleLogoutAll(true)}
                className="min-h-[40px] rounded-[10px] border border-line-strong px-4 text-[13px] font-semibold text-foreground hover:border-brand hover:text-accent-text disabled:opacity-55"
              >
                Sign Out Other Devices
              </button>
              <button
                type="button"
                disabled={logoutBusy}
                onClick={() => handleLogoutAll(false)}
                className="min-h-[40px] rounded-[10px] border border-rose-400/40 px-4 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 disabled:opacity-55 [html[data-theme='light']_&]:text-rose-700"
              >
                Logout All Devices (Including This One)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LOGIN HISTORY */}
      {activeTab === 'history' && (
        <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-[17px] font-bold text-foreground">Recent Sign-In Audit Log</h2>
            <p className="mt-0.5 text-[13px] text-secondary">
              Tracks successful sign-ins, failed password attempts, 2FA failures, and password resets.
            </p>
          </div>
          {!data.loginHistory?.length ? (
            <p className="p-6 text-[14px] text-secondary">No login history recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-line bg-canvas/50 text-[11.5px] uppercase tracking-wider text-secondary">
                  <tr>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Device / Browser</th>
                    <th className="px-4 py-3">IP Address</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.loginHistory.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-bold uppercase ${historyStatusBadge(item.status)}`}>
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{item.email}</td>
                      <td className="px-4 py-3 text-secondary">{item.deviceLabel}</td>
                      <td className="px-4 py-3 font-mono text-[12px] text-secondary">{item.ip || '—'}</td>
                      <td className="px-4 py-3 text-secondary">{formatAdminDate(item.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ROLE-BASED PERMISSIONS & USERS */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {ROLE_MATRIX.map((r) => (
              <div key={r.role} className="rounded-[12px] border border-line bg-surface p-4">
                <p className="font-display text-[15px] font-bold text-foreground">{r.label}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-secondary">{r.desc}</p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display text-[17px] font-bold text-foreground">Admin Users</h2>
            </div>
            <ul className="divide-y divide-line">
              {(data.admins || []).map((u) => {
                const isSelf = u.id === currentAdmin?.id
                return (
                  <li key={u.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="font-semibold text-[14.5px] text-foreground">
                        {u.name} {isSelf && <span className="text-[11.5px] text-accent-text">(You)</span>}
                      </p>
                      <p className="text-[12.5px] text-secondary">
                        {u.email} · 2FA: {u.twoFactorEnabled ? 'On' : 'Off'} · Last login: {formatAdminDate(u.lastLoginAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        aria-label={`Role for ${u.email}`}
                        disabled={!isSuperAdmin || isSelf}
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                        className="h-[36px] rounded-[8px] border border-line-strong bg-canvas px-2.5 text-[12.5px] text-foreground disabled:opacity-55"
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
                            className="h-[36px] rounded-[8px] border border-line-strong px-3 text-[12px] font-semibold text-foreground"
                          >
                            {u.active ? 'Disable' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="h-[36px] rounded-[8px] border border-rose-400/40 px-3 text-[12px] font-semibold text-rose-400"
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

          {isSuperAdmin && (
            <form onSubmit={handleCreateUser} className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
              <h3 className="font-display text-[16px] font-bold text-foreground">Add Admin User</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={newUser.name}
                  onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                  className={adminInputCls}
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={newUser.email}
                  onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                  className={adminInputCls}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Password (8+ chars)"
                  value={newUser.password}
                  onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                  className={adminInputCls}
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                  className={adminInputCls}
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={userBusy}
                className="min-h-[40px] rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy disabled:opacity-55"
              >
                {userBusy ? 'Creating...' : '+ Add Admin User'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 4: DATABASE BACKUPS */}
      {activeTab === 'backups' && (
        <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-[17px] font-bold text-foreground">
                Full Database Backup Snapshot
              </h2>
              <p className="mt-0.5 text-[13px] text-secondary">
                Download a complete JSON backup of your website settings, projects, 87+ services, team members, blogs, client inquiries, and media metadata. Passwords and 2FA secrets are excluded for security.
              </p>
            </div>
            <button
              type="button"
              disabled={backupBusy || !isSuperAdmin}
              onClick={handleDownloadBackup}
              className="min-h-[42px] rounded-[10px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {backupBusy ? 'Preparing Backup...' : 'Download JSON Backup ↓'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(data.backupSummary || {}).map(([key, count]) => (
              <div key={key} className="rounded-[10px] border border-line bg-canvas/60 p-3.5">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-foreground tabular-nums">{count}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
