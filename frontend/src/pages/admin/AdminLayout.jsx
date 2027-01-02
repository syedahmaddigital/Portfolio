import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  completePasswordReset,
  fetchAdminOverview,
  fetchAdminProfile,
  loginAdmin,
  requestPasswordReset,
  verifyAdmin2FA,
} from '../../api.js'
import SEO from '../../components/ui/SEO.jsx'
import { PERMISSIONS, getRoleLabel } from '../../config/rbac.js'
import { brand } from '../../data.js'
import { ADMIN_TOKEN_KEY, adminInputCls, formatAdminDate } from './adminUtils.js'
import { PermissionsProvider, buildPermissionChecker } from './permissions/index.js'

function NavIcon({ id, className = 'h-[18px] w-[18px]' }) {
  switch (id) {
    case 'overview':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      )
    case 'homepage':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
        </svg>
      )
    case 'inquiries':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" />
          <path d="m22 8-10 6L2 8" />
        </svg>
      )
    case 'projects':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        </svg>
      )
    case 'services':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
          <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
        </svg>
      )
    case 'team':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'blogs':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8M8 11h6" />
        </svg>
      )
    case 'media':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m21 15-5-5L5 20" />
        </svg>
      )
    case 'settings':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      )
    case 'security':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    default:
      return null
  }
}

const ROUTE_TITLES = {
  '/admin': 'Overview',
  '/admin/homepage': 'Homepage',
  '/admin/inquiries': 'Inquiries',
  '/admin/projects': 'Projects',
  '/admin/services': 'Services',
  '/admin/team': 'Team Members',
  '/admin/blogs': 'Blogs & SEO',
  '/admin/media': 'Media Library',
  '/admin/settings': 'Website Settings',
  '/admin/security': 'Security',
}

export default function AdminLayout({ theme = 'dark', toggleTheme }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const notifRef = useRef(null)
  const inviteQueryToken = useMemo(() => new URLSearchParams(search).get('invite') || '', [search])
  const resetQueryEmail = useMemo(() => new URLSearchParams(search).get('reset') || '', [search])
  const activatedParam = useMemo(() => new URLSearchParams(search).get('activated') === '1', [search])
  const emailQueryParam = useMemo(() => new URLSearchParams(search).get('email') || '', [search])
  const [token, setToken] = useState(() => {
    if (typeof window === 'undefined') return ''
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY) || ''
  })
  const [admin, setAdmin] = useState(null)
  const [overview, setOverview] = useState(null)
  const [uploadedAssets, setUploadedAssets] = useState([])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [nowTs, setNowTs] = useState(() => Date.now())
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [loading, setLoading] = useState(false)
  const [banner, setBanner] = useState({ type: '', text: '' })

  // Direct login gate state when visiting any /admin/* route while signed out
  const [loginStep, setLoginStep] = useState(() => (resetQueryEmail ? 'reset' : 'login')) // 'login' | '2fa' | 'forgot' | 'reset'
  const [loginEmail, setLoginEmail] = useState(() => resetQueryEmail || emailQueryParam)
  const [loginPassword, setLoginPassword] = useState('')
  const [tempToken, setTempToken] = useState('')
  const [twoFaCode, setTwoFaCode] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [resetNewPwd, setResetNewPwd] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [loginNotice, setLoginNotice] = useState(() =>
    activatedParam
      ? 'Your account is now active. Sign in with your email and newly created password.'
      : '',
  )

  useEffect(() => {
    if (inviteQueryToken && !token) {
      navigate(`/admin/accept-invitation?token=${encodeURIComponent(inviteQueryToken)}`, {
        replace: true,
      })
    }
  }, [inviteQueryToken, token, navigate])

  const clearSession = useCallback((reason = '') => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(ADMIN_TOKEN_KEY)
    }
    setToken('')
    setAdmin(null)
    setOverview(null)
    if (reason) setLoginError(reason)
  }, [])

  const notify = useCallback((type, text) => {
    setBanner({ type, text })
  }, [])

  const refreshData = useCallback(
    async (overrideToken) => {
      const activeToken = overrideToken || token
      if (!activeToken) return
      setLoading(true)
      try {
        const [profileRes, overviewRes] = await Promise.all([
          fetchAdminProfile(activeToken),
          fetchAdminOverview(activeToken),
        ])
        setAdmin(profileRes.admin)
        setOverview(overviewRes)
        setNowTs(Date.now())
        setRefreshVersion((v) => v + 1)
      } catch (err) {
        if (
          err.message?.toLowerCase().includes('session') ||
          err.message?.toLowerCase().includes('authentication')
        ) {
          clearSession()
        } else {
          notify('error', err.message || 'Could not load dashboard data.')
        }
      } finally {
        setLoading(false)
      }
    },
    [token, clearSession, notify],
  )

  useEffect(() => {
    if (!token) return undefined
    let alive = true
    Promise.all([fetchAdminProfile(token), fetchAdminOverview(token)])
      .then(([profileRes, overviewRes]) => {
        if (!alive) return
        setAdmin(profileRes.admin)
        setOverview(overviewRes)
        setNowTs(Date.now())
      })
      .catch((err) => {
        if (!alive) return
        const msg = err.message || ''
        if (
          /session|authentication|suspended|disabled|pending|valid role|expired/i.test(msg)
        ) {
          clearSession(msg)
        } else {
          setBanner({ type: 'error', text: msg || 'Could not load dashboard data.' })
        }
      })
    return () => {
      alive = false
    }
  }, [token, clearSession])

  // Refresh verified role & effective permissions live on route navigation or window focus
  // so role changes or account suspension take effect immediately without stale UI state.
  useEffect(() => {
    if (!token) return undefined
    let active = true
    const syncPermissions = () => {
      fetchAdminProfile(token)
        .then((res) => {
          if (active && res?.admin) setAdmin(res.admin)
        })
        .catch((err) => {
          if (!active) return
          const msg = err.message || ''
          if (/session|authentication|suspended|disabled|pending|valid role|expired/i.test(msg)) {
            clearSession(msg)
          }
        })
    }

    syncPermissions()
    window.addEventListener('focus', syncPermissions)
    return () => {
      active = false
      window.removeEventListener('focus', syncPermissions)
    }
  }, [token, pathname, clearSession])

  useEffect(() => {
    if (!sidebarOpen) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebarOpen])

  useEffect(() => {
    if (!notifOpen) return undefined
    const onPointerDown = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setNotifOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [notifOpen])

  const unreadNotifications = useMemo(() => {
    const msgs = (overview?.messages || []).filter((m) => !m.isSpam && m.status !== 'spam')
    const newLeads = msgs.filter((m) => m.status === 'new').map((m) => ({
      id: `lead-${m.id}`,
      inquiryId: m.id,
      type: 'lead',
      title: `New inquiry from ${m.name}`,
      subtitle: m.service || 'General Inquiry',
      time: m.createdAt,
    }))
    const dueFollowups = msgs
      .filter((m) => {
        if (!m.followUpAt) return false
        const t = new Date(m.followUpAt).getTime()
        return !Number.isNaN(t) && t <= nowTs + 24 * 60 * 60 * 1000
      })
      .map((m) => ({
        id: `fu-${m.id}`,
        inquiryId: m.id,
        type: 'followup',
        title: `Follow-up due: ${m.name}`,
        subtitle: m.followUpNote || m.service || 'Scheduled follow-up',
        time: m.followUpAt,
      }))
    return [...newLeads, ...dueFollowups].slice(0, 8)
  }, [overview?.messages, nowTs])

  const completeGateAuth = (data) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token)
    }
    setToken(data.token)
    setAdmin(data.admin)
    setLoginPassword('')
    setTwoFaCode('')
    setTempToken('')
    setLoginStep('login')
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (loginBusy) return
    setLoginError('')
    setLoginNotice('')
    const cleanEmail = loginEmail.trim().toLowerCase()
    if (!cleanEmail || !loginPassword) {
      setLoginError('Please enter your admin email and password.')
      return
    }
    setLoginBusy(true)
    try {
      const data = await loginAdmin({ email: cleanEmail, password: loginPassword })
      if (data.requires2FA && data.tempToken) {
        setTempToken(data.tempToken)
        setLoginStep('2fa')
      } else {
        completeGateAuth(data)
      }
    } catch (err) {
      setLoginError(err.message || 'Invalid email or password.')
    } finally {
      setLoginBusy(false)
    }
  }

  const handle2FASubmit = async (e) => {
    e.preventDefault()
    if (loginBusy) return
    setLoginError('')
    setLoginBusy(true)
    try {
      const data = await verifyAdmin2FA({ tempToken, code: twoFaCode.trim() })
      completeGateAuth(data)
    } catch (err) {
      setLoginError(err.message || 'Invalid 2FA verification code.')
    } finally {
      setLoginBusy(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    if (loginBusy) return
    setLoginError('')
    setLoginNotice('')
    setLoginBusy(true)
    try {
      const res = await requestPasswordReset(loginEmail.trim().toLowerCase())
      setLoginNotice(res.message || 'Recovery code generated.')
      setLoginStep('reset')
    } catch (err) {
      setLoginError(err.message || 'Could not request recovery code.')
    } finally {
      setLoginBusy(false)
    }
  }

  const handleResetSubmit = async (e) => {
    e.preventDefault()
    if (loginBusy) return
    setLoginError('')
    setLoginNotice('')
    setLoginBusy(true)
    try {
      const res = await completePasswordReset({
        email: loginEmail.trim().toLowerCase(),
        code: resetCode.trim(),
        newPassword: resetNewPwd,
      })
      setLoginNotice(res.message || 'Password updated. Sign in with your new password.')
      setResetCode('')
      setResetNewPwd('')
      setLoginPassword('')
      setLoginStep('login')
    } catch (err) {
      setLoginError(err.message || 'Could not reset password.')
    } finally {
      setLoginBusy(false)
    }
  }

  const stats = overview?.stats || {}
  const normalizedPath = pathname.replace(/\/+$/, '') || '/admin'
  const pageTitle = ROUTE_TITLES[normalizedPath] || 'Overview'

  const allNavItems = [
    { id: 'overview', to: '/admin', label: 'Overview', end: true, permission: PERMISSIONS.DASHBOARD_VIEW },
    { id: 'homepage', to: '/admin/homepage', label: 'Homepage', permission: PERMISSIONS.HOMEPAGE_READ },
    { id: 'inquiries', to: '/admin/inquiries', label: 'Inquiries', badge: stats.newMessagesCount || 0, permission: PERMISSIONS.INQUIRIES_READ },
    { id: 'projects', to: '/admin/projects', label: 'Projects', badge: stats.projectsCount || 0, permission: PERMISSIONS.PROJECTS_READ },
    { id: 'services', to: '/admin/services', label: 'Services', badge: stats.servicesCount || 87, permission: PERMISSIONS.SERVICES_READ },
    { id: 'team', to: '/admin/team', label: 'Team Members', badge: stats.teamCount || 0, permission: PERMISSIONS.TEAM_READ },
    { id: 'blogs', to: '/admin/blogs', label: 'Blogs & SEO', badge: stats.publishedBlogsCount || 0, permission: PERMISSIONS.BLOGS_READ },
    { id: 'media', to: '/admin/media', label: 'Media Library', permission: PERMISSIONS.MEDIA_READ },
    { id: 'settings', to: '/admin/settings', label: 'Website Settings', permission: PERMISSIONS.SETTINGS_READ },
    { id: 'security', to: '/admin/security', label: 'Security', permission: PERMISSIONS.SECURITY_SELF },
  ]

  const { can, canAny, canAll } = useMemo(
    () => buildPermissionChecker(admin?.permissions),
    [admin?.permissions],
  )

  const navItems = admin?.permissions
    ? allNavItems.filter((item) => can(item.permission))
    : []

  if (!token) {
    return (
      <>
        <SEO title="Admin Sign In" path="/admin" noIndex />
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-foreground">
          <div className="w-full max-w-md space-y-6 rounded-[16px] border border-line bg-surface p-6 shadow-[0_24px_64px_rgba(0,0,0,0.28)] sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <img src={brand.logo} alt="" aria-hidden="true" width="34" height="34" className="h-8 w-8 object-contain" />
                <span className="leading-tight">
                  <span className="block font-display text-[15px] font-bold text-foreground">
                    {brand.shortName}
                  </span>
                  <span className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-accent-text">
                    Admin Console
                  </span>
                </span>
              </Link>
              <Link to="/" className="text-[13px] font-medium text-secondary hover:text-foreground">
                ← Website
              </Link>
            </div>

            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-extrabold tracking-[-0.025em] text-foreground">
                {loginStep === '2fa'
                  ? 'Two-Factor Verification'
                  : loginStep === 'login'
                    ? 'Sign in to Dashboard'
                    : 'Reset Admin Password'}
              </h1>
              <p className="text-[14px] text-secondary">
                {loginStep === '2fa'
                  ? 'Enter your 6-digit authenticator code or a backup code.'
                  : 'Manage projects, homepage, services, blogs, media, settings and security.'}
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-[10px] border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-[13.5px] text-rose-300 [html[data-theme='light']_&]:text-rose-700"
              >
                {loginError}
              </div>
            )}

            {loginNotice && (
              <div
                role="status"
                className="rounded-[10px] border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-[13.5px] text-emerald-300 [html[data-theme='light']_&]:text-emerald-800"
              >
                {loginNotice}
              </div>
            )}

            {loginStep === 'login' && (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="dash-login-email" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
                    Admin Email
                  </label>
                  <input
                    id="dash-login-email"
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="syedahmaddigital@gmail.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="dash-login-password" className="text-[13.5px] font-medium text-foreground">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginError('')
                        setLoginNotice('')
                        setLoginStep('forgot')
                      }}
                      className="text-[12.5px] font-medium text-accent-text hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="dash-login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className={adminInputCls}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loginBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  <span>{loginBusy ? 'Signing In...' : 'Open Dashboard ↗'}</span>
                </button>
              </form>
            )}

            {loginStep === '2fa' && (
              <form onSubmit={handle2FASubmit} className="space-y-4">
                <input
                  type="text"
                  required
                  autoFocus
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                  placeholder="6-digit code or backup code"
                  className={adminInputCls}
                />
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {loginBusy ? 'Verifying...' : 'Verify & Open Dashboard'}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginStep('login')}
                  className="w-full text-center text-[13px] text-secondary hover:text-foreground"
                >
                  ← Back to sign in
                </button>
              </form>
            )}

            {loginStep === 'forgot' && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="syedahmaddigital@gmail.com"
                  className={adminInputCls}
                />
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {loginBusy ? 'Generating...' : 'Request Recovery Code'}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginStep('login')}
                  className="w-full text-center text-[13px] text-secondary hover:text-foreground"
                >
                  ← Back to sign in
                </button>
              </form>
            )}

            {loginStep === 'reset' && (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit recovery code"
                  className={adminInputCls}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={resetNewPwd}
                  onChange={(e) => setResetNewPwd(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className={adminInputCls}
                />
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {loginBusy ? 'Resetting...' : 'Reset Password'}
                </button>
                <button
                  type="button"
                  onClick={() => setLoginStep('login')}
                  className="w-full text-center text-[13px] text-secondary hover:text-foreground"
                >
                  ← Back to sign in
                </button>
              </form>
            )}
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <SEO title={`Admin — ${pageTitle}`} path={pathname} noIndex />

      <div className="flex min-h-screen bg-canvas text-foreground">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#080F1C]/75 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* SIDEBAR WITH REAL REACT ROUTER NAVLINKS (FIXED ON DESKTOP, DRAWER ON MOBILE) */}
        <aside
          aria-label="Admin sidebar navigation"
          className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[260px] shrink-0 flex-col justify-between border-r border-line bg-[#080F1C] text-[#FFFFFF] transition-transform duration-200 ease-out lg:translate-x-0 [html[data-theme='light']_&]:bg-white [html[data-theme='light']_&]:text-ink ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex h-[62px] shrink-0 items-center justify-between border-b border-line px-5">
              <Link to="/admin" className="inline-flex items-center gap-2.5">
                <img src={brand.logo} alt="" aria-hidden="true" width="32" height="32" className="h-8 w-8 shrink-0 object-contain" />
                <span className="leading-tight">
                  <span className="block font-display text-[14.5px] font-bold tracking-[-0.02em]">
                    {brand.shortName}
                  </span>
                  <span className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-accent-text">
                    Admin Panel
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="grid h-9 w-9 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground lg:hidden"
              >
                ✕
              </button>
            </div>

            <nav data-lenis-prevent className="admin-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-3 py-3" aria-label="Dashboard sections">
              <p className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-secondary">
                Workspace
              </p>
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => {
                    setSidebarOpen(false)
                    setBanner({ type: '', text: '' })
                  }}
                  className={({ isActive }) =>
                    `flex min-h-[38px] w-full items-center justify-between rounded-[9px] px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
                      isActive
                        ? 'bg-brand font-semibold text-navy'
                        : 'text-secondary hover:bg-surface hover:text-foreground'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-2.5">
                        <NavIcon id={item.id} />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                            isActive ? 'bg-navy/15 text-navy' : 'bg-surface text-accent-text'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="shrink-0 border-t border-line p-3">
            <button
              type="button"
              onClick={clearSession}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[9px] border border-line text-[13px] font-semibold text-rose-400 transition-colors hover:border-rose-400/50 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT SHELL + NESTED ROUTE OUTLET */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-[260px]">
          <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar navigation"
                className="grid h-10 w-10 shrink-0 place-content-center rounded-[9px] border border-line text-foreground hover:bg-surface lg:hidden"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </button>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                  Admin / {pageTitle}
                </p>
                <h1 className="truncate font-display text-[19px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[21px]">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* Live Website */}
              <Link
                to="/"
                title="Open Live Website"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[9px] border border-line-strong bg-surface/60 px-2.5 text-[12.5px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text sm:px-3.5"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18" />
                </svg>
                <span className="hidden md:inline">Live Website</span>
                <span aria-hidden="true" className="hidden text-[11px] opacity-80 md:inline">↗</span>
              </Link>

              {/* Notifications Bell + Popover */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label={`Notifications (${unreadNotifications.length})`}
                  aria-expanded={notifOpen}
                  title="Notifications"
                  className="relative grid h-[38px] w-[38px] place-content-center rounded-[9px] border border-line-strong bg-surface/60 text-foreground transition-colors hover:border-brand hover:text-accent-text"
                >
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadNotifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-navy tabular-nums">
                      {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="dialog"
                    aria-label="Notifications"
                    className="absolute right-0 mt-2 w-[310px] overflow-hidden rounded-[13px] border border-line bg-surface shadow-[0_20px_50px_rgba(0,0,0,0.45)] sm:w-[340px]"
                  >
                    <div className="flex items-center justify-between border-b border-line bg-canvas/55 px-4 py-3">
                      <p className="text-[12.5px] font-bold text-foreground">
                        Notifications
                        {unreadNotifications.length > 0 && (
                          <span className="ml-1.5 rounded bg-brand/15 px-1.5 py-0.5 text-[11px] font-bold text-accent-text">
                            {unreadNotifications.length}
                          </span>
                        )}
                      </p>
                      <Link
                        to="/admin/inquiries"
                        onClick={() => setNotifOpen(false)}
                        className="text-[12px] font-semibold text-accent-text hover:underline"
                      >
                        View All →
                      </Link>
                    </div>

                    {unreadNotifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-[13px] text-secondary">
                        All caught up — no new leads or overdue follow-ups right now.
                      </div>
                    ) : (
                      <ul className="admin-scroll max-h-[300px] divide-y divide-line overflow-y-auto">
                        {unreadNotifications.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false)
                                navigate(`/admin/inquiries?id=${encodeURIComponent(item.inquiryId)}`)
                              }}
                              className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-canvas/60"
                            >
                              <span
                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                  item.type === 'followup' ? 'bg-amber-400' : 'bg-brand'
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] font-semibold text-foreground">
                                  {item.title}
                                </p>
                                <p className="truncate text-[12px] text-secondary">{item.subtitle}</p>
                                <p className="mt-0.5 text-[11px] text-secondary/80">
                                  {formatAdminDate(item.time)}
                                </p>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Light / Dark Mode Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="grid h-[38px] w-[38px] place-content-center rounded-[9px] border border-line-strong bg-surface/60 text-foreground transition-colors hover:border-brand hover:text-accent-text"
              >
                {theme === 'dark' ? (
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                ) : (
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                )}
              </button>

              {/* Refresh */}
              <button
                type="button"
                onClick={() => refreshData()}
                disabled={loading}
                aria-label="Refresh dashboard data"
                title="Refresh"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[9px] border border-line-strong px-2.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-surface disabled:opacity-50 sm:px-3"
              >
                <svg
                  className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                <span className="hidden sm:inline">{loading ? 'Syncing...' : 'Refresh'}</span>
              </button>

              {/* Admin Chip */}
              <div className="hidden items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3 py-1.5 xl:flex">
                <span className="grid h-7 w-7 place-content-center rounded-md bg-brand text-[11px] font-extrabold text-navy">
                  {(admin?.fullName || admin?.name || 'SA').slice(0, 2).toUpperCase()}
                </span>
                <span className="text-[12.5px] leading-tight">
                  <span className="block font-semibold text-foreground">{admin?.fullName || admin?.name || 'Admin'}</span>
                  <span className="block text-[11px] text-accent-text">
                    {admin?.role ? getRoleLabel(admin.role) : admin?.email || 'Super Admin'}
                  </span>
                </span>
              </div>
            </div>
          </header>

          <div className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
            {banner.text && (
              <div
                role={banner.type === 'error' ? 'alert' : 'status'}
                className={`flex items-center justify-between gap-4 rounded-[12px] border px-4 py-3 text-[13.5px] ${
                  banner.type === 'error'
                    ? 'border-rose-400/40 bg-rose-500/10 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
                    : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                }`}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner({ type: '', text: '' })}
                  className="text-xs font-semibold opacity-75 hover:opacity-100"
                >
                  Dismiss
                </button>
              </div>
            )}

            <Suspense
              fallback={
                <div className="py-12 text-center text-[14px] text-secondary">
                  Loading workspace...
                </div>
              }
            >
              <PermissionsProvider admin={admin}>
                <Outlet
                  context={{
                    token,
                    setSessionToken: setToken,
                    clearSession,
                    admin,
                    can,
                    canAny,
                    canAll,
                    overview,
                    refreshData,
                    refreshVersion,
                    notify,
                    uploadedAssets,
                    setUploadedAssets,
                  }}
                />
              </PermissionsProvider>
            </Suspense>
          </div>
        </div>
      </div>
    </>
  )
}
