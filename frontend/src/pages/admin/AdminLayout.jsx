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
import { ADMIN_TOKEN_KEY, adminInputCls, formatRelativeTime } from './adminUtils.js'
import { PermissionsProvider, buildPermissionChecker } from './permissions/index.js'
import { AdminToast } from './ui/AdminUI.jsx'

const SIDEBAR_COLLAPSED_KEY = 'sa-admin-sidebar-collapsed'

function NavIcon({ id, className = 'h-[17px] w-[17px] shrink-0' }) {
  switch (id) {
    case 'overview':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      )
    case 'homepage':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
        </svg>
      )
    case 'inquiries':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      )
    case 'projects':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
        </svg>
      )
    case 'services':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
          <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
          <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
        </svg>
      )
    case 'team':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'blogs':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8M8 11h6" />
        </svg>
      )
    case 'media':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      )
    case 'settings':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      )
    case 'security':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    default:
      return null
  }
}

const ROUTE_META = {
  '/admin': { title: 'Overview', group: 'Workspace' },
  '/admin/homepage': { title: 'Homepage', group: 'Workspace' },
  '/admin/inquiries': { title: 'Inquiries', group: 'Workspace' },
  '/admin/projects': { title: 'Projects', group: 'Content' },
  '/admin/services': { title: 'Services', group: 'Content' },
  '/admin/team': { title: 'Team Members', group: 'Content' },
  '/admin/blogs': { title: 'Blogs & SEO', group: 'Content' },
  '/admin/media': { title: 'Media Library', group: 'Content' },
  '/admin/settings': { title: 'Website Settings', group: 'System' },
  '/admin/security': { title: 'Security', group: 'System' },
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'SA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function AdminLayout({ theme = 'dark', toggleTheme }) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const notifRef = useRef(null)
  const accountRef = useRef(null)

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
  })
  const [notifOpen, setNotifOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [nowTs, setNowTs] = useState(() => Date.now())
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [loading, setLoading] = useState(false)
  const [banner, setBanner] = useState({ type: '', text: '' })

  // Direct login gate state when visiting any /admin/* route while signed out
  const [loginStep, setLoginStep] = useState(() => (resetQueryEmail ? 'reset' : 'login'))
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

  // Scope SaaS design tokens to document.body while inside /admin so modals & portals match too
  useEffect(() => {
    document.body.classList.add('admin-shell')
    return () => {
      document.body.classList.remove('admin-shell')
    }
  }, [])

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0')
      }
      return next
    })
  }, [])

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
    setAccountOpen(false)
    setNotifOpen(false)
    if (reason) setLoginError(reason)
  }, [])

  const notify = useCallback((type, text) => {
    setBanner({ type, text })
  }, [])

  // Auto-dismiss success toast notifications after 4.5 seconds
  useEffect(() => {
    if (!banner.text || banner.type === 'error') return undefined
    const timer = window.setTimeout(() => {
      setBanner({ type: '', text: '' })
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [banner])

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
        if (/session|authentication|suspended|disabled|pending|valid role|expired/i.test(msg)) {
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
    if (!notifOpen && !accountOpen) return undefined
    const onPointerDown = (e) => {
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
      if (accountOpen && accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        setAccountOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [notifOpen, accountOpen])

  const unreadNotifications = useMemo(() => {
    const msgs = (overview?.messages || []).filter((m) => !m.isSpam && m.status !== 'spam')
    const newLeads = msgs
      .filter((m) => m.status === 'new')
      .map((m) => ({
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
  const routeInfo = ROUTE_META[normalizedPath] || { title: 'Overview', group: 'Workspace' }
  const pageTitle = routeInfo.title

  const { can, canAny, canAll } = useMemo(
    () => buildPermissionChecker(admin?.permissions),
    [admin?.permissions],
  )

  const navGroups = useMemo(() => {
    if (!admin?.permissions) return []
    const groups = [
      {
        id: 'workspace',
        label: 'Workspace',
        items: [
          { id: 'overview', to: '/admin', label: 'Overview', end: true, permission: PERMISSIONS.DASHBOARD_VIEW },
          { id: 'homepage', to: '/admin/homepage', label: 'Homepage', permission: PERMISSIONS.HOMEPAGE_READ },
          {
            id: 'inquiries',
            to: '/admin/inquiries',
            label: 'Inquiries',
            badge: stats.newMessagesCount || 0,
            highlightBadge: (stats.newMessagesCount || 0) > 0,
            permission: PERMISSIONS.INQUIRIES_READ,
          },
        ],
      },
      {
        id: 'content',
        label: 'Content Management',
        items: [
          { id: 'projects', to: '/admin/projects', label: 'Projects', badge: stats.projectsCount || 0, permission: PERMISSIONS.PROJECTS_READ },
          { id: 'services', to: '/admin/services', label: 'Services', badge: stats.servicesCount || 87, permission: PERMISSIONS.SERVICES_READ },
          { id: 'team', to: '/admin/team', label: 'Team Members', badge: stats.teamCount || 0, permission: PERMISSIONS.TEAM_READ },
          { id: 'blogs', to: '/admin/blogs', label: 'Blogs & SEO', badge: stats.publishedBlogsCount || 0, permission: PERMISSIONS.BLOGS_READ },
          { id: 'media', to: '/admin/media', label: 'Media Library', permission: PERMISSIONS.MEDIA_READ },
        ],
      },
      {
        id: 'system',
        label: 'System',
        items: [
          { id: 'settings', to: '/admin/settings', label: 'Website Settings', permission: PERMISSIONS.SETTINGS_READ },
          { id: 'security', to: '/admin/security', label: 'Security', permission: PERMISSIONS.SECURITY_SELF },
        ],
      },
    ]

    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => can(item.permission)),
      }))
      .filter((group) => group.items.length > 0)
  }, [admin?.permissions, can, stats.newMessagesCount, stats.projectsCount, stats.publishedBlogsCount, stats.servicesCount, stats.teamCount])

  const displayName = admin?.fullName || admin?.name || 'Admin'
  const roleLabel = admin?.role ? getRoleLabel(admin.role) : 'Administrator'
  const userInitials = getInitials(displayName)

  if (!token) {
    return (
      <>
        <SEO title="Admin Sign In" path="/admin" noIndex />
        <div className="admin-shell flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-foreground">
          <div className="w-full max-w-[420px] space-y-6 rounded-[14px] border border-line bg-surface p-6 shadow-[0_24px_64px_rgba(0,0,0,0.4)] sm:p-8 [html[data-theme='light']_&]:shadow-[0_16px_44px_rgba(9,9,11,0.08)]">
            <div className="flex items-center justify-between gap-3">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-content-center rounded-[9px] border border-line bg-canvas-subtle">
                  <img src={brand.logo} alt="" aria-hidden="true" width="24" height="24" className="h-6 w-6 object-contain" />
                </span>
                <span className="leading-tight">
                  <span className="block text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">
                    {brand.shortName}
                  </span>
                  <span className="block text-[12px] text-secondary">Admin Console</span>
                </span>
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium text-secondary transition-colors hover:bg-canvas-subtle hover:text-foreground"
              >
                <span aria-hidden="true">←</span>
                <span>Website</span>
              </Link>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.025em] text-foreground">
                {loginStep === '2fa'
                  ? 'Two-Factor Verification'
                  : loginStep === 'login'
                    ? 'Sign in to your workspace'
                    : 'Reset your password'}
              </h1>
              <p className="text-[14px] leading-relaxed text-secondary">
                {loginStep === '2fa'
                  ? 'Enter the 6-digit code from your authenticator app or a recovery backup code.'
                  : 'Access projects, inquiries, team members, content, and system settings.'}
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-[9px] border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-[13.5px] text-rose-400 [html[data-theme='light']_&]:text-rose-700"
              >
                {loginError}
              </div>
            )}

            {loginNotice && (
              <div
                role="status"
                className="rounded-[9px] border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-[13.5px] text-emerald-400 [html[data-theme='light']_&]:text-emerald-800"
              >
                {loginNotice}
              </div>
            )}

            {loginStep === 'login' && (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="dash-login-email" className="mb-1.5 block text-[13px] font-medium text-foreground">
                    Email address
                  </label>
                  <input
                    id="dash-login-email"
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="name@syedahmad.site"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className={adminInputCls}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="dash-login-password" className="text-[13px] font-medium text-foreground">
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
                  className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-[8px] bg-brand px-4 text-[14px] font-semibold text-[#09090B] transition-colors duration-150 hover:bg-[#38DCF4] disabled:opacity-55"
                >
                  <span>{loginBusy ? 'Signing in...' : 'Continue to Dashboard'}</span>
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
                  className="inline-flex h-[42px] w-full items-center justify-center rounded-[8px] bg-brand px-4 text-[14px] font-semibold text-[#09090B] transition-colors hover:bg-[#38DCF4] disabled:opacity-55"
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
                  placeholder="name@syedahmad.site"
                  className={adminInputCls}
                />
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="inline-flex h-[42px] w-full items-center justify-center rounded-[8px] bg-brand px-4 text-[14px] font-semibold text-[#09090B] transition-colors hover:bg-[#38DCF4] disabled:opacity-55"
                >
                  {loginBusy ? 'Sending code...' : 'Send Recovery Code'}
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
                  className="inline-flex h-[42px] w-full items-center justify-center rounded-[8px] bg-brand px-4 text-[14px] font-semibold text-[#09090B] transition-colors hover:bg-[#38DCF4] disabled:opacity-55"
                >
                  {loginBusy ? 'Updating password...' : 'Reset Password'}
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

      <div className="admin-shell flex min-h-screen bg-canvas text-foreground">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* COLLAPSIBLE ENTERPRISE SIDEBAR (248px expanded / 72px rail on desktop, slide-over on mobile) */}
        <aside
          aria-label="Admin sidebar navigation"
          className={`fixed inset-y-0 left-0 z-50 flex h-dvh shrink-0 flex-col border-r border-line bg-[#0D121C] text-foreground transition-[width,transform] duration-200 ease-out [html[data-theme='light']_&]:bg-[#F1F5F9] lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } ${sidebarCollapsed ? 'w-[248px] lg:w-[72px]' : 'w-[248px]'}`}
        >
          {/* Brand Header */}
          <div
            className={`flex h-[64px] shrink-0 items-center border-b border-line ${
              sidebarCollapsed ? 'justify-between px-4 lg:justify-center lg:px-0' : 'justify-between px-4'
            }`}
          >
            <Link
              to="/admin"
              title={brand.name}
              className="flex min-w-0 items-center gap-2.5 rounded-[8px] py-1 transition-opacity hover:opacity-90"
            >
              <span className="grid h-8 w-8 shrink-0 place-content-center rounded-[8px] border border-line bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
                <img
                  src={brand.logo}
                  alt=""
                  aria-hidden="true"
                  width="20"
                  height="20"
                  className="h-5 w-5 object-contain"
                />
              </span>
              <span className={`min-w-0 leading-tight ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <span className="block truncate text-[14px] font-semibold tracking-[-0.015em] text-foreground">
                  {brand.shortName}
                </span>
                <span className="block truncate text-[11.5px] font-normal text-secondary">
                  Admin Console
                </span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="grid h-8 w-8 place-content-center rounded-[8px] text-secondary transition-colors hover:bg-canvas-subtle hover:text-foreground lg:hidden"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav
            data-lenis-prevent
            aria-label="Dashboard sections"
            className="admin-scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4"
          >
            {navGroups.map((group, groupIndex) => (
              <div key={group.id} className="space-y-1">
                {sidebarCollapsed ? (
                  groupIndex > 0 && (
                    <div className="mx-auto my-2 hidden h-px w-7 bg-line lg:block" aria-hidden="true" />
                  )
                ) : null}
                <p
                  className={`px-2.5 pb-1 text-[11px] font-medium tracking-[0.04em] text-secondary/75 uppercase ${
                    sidebarCollapsed ? 'lg:hidden' : ''
                  }`}
                >
                  {group.label}
                </p>

                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `group relative flex h-[38px] w-full items-center rounded-[8px] text-[14px] transition-colors duration-150 ${
                          sidebarCollapsed
                            ? 'justify-between px-2.5 lg:justify-center lg:px-0'
                            : 'justify-between px-2.5'
                        } ${
                          isActive
                            ? 'bg-[#22D3EE]/[0.10] font-medium text-foreground [html[data-theme="light"]_&]:bg-[#08647C]/[0.10]'
                            : 'font-medium text-secondary hover:bg-canvas-subtle/80 hover:text-foreground'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-[#22D3EE] [html[data-theme='light']_&]:bg-[#08647C]"
                            />
                          )}

                          <span className="flex min-w-0 items-center gap-2.5">
                            <NavIcon
                              id={item.id}
                              className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                                isActive
                                  ? 'text-accent-text'
                                  : 'text-secondary group-hover:text-foreground'
                              }`}
                            />
                            <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                              {item.label}
                            </span>
                          </span>

                          {typeof item.badge === 'number' && item.badge > 0 && (
                            <>
                              <span
                                className={`ml-2 shrink-0 rounded-[6px] px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                                  sidebarCollapsed ? 'lg:hidden' : ''
                                } ${
                                  item.highlightBadge || isActive
                                    ? 'bg-[#22D3EE]/15 text-accent-text'
                                    : 'bg-canvas-subtle text-secondary'
                                }`}
                              >
                                {item.badge}
                              </span>
                              {sidebarCollapsed && item.highlightBadge && (
                                <span
                                  aria-hidden="true"
                                  className="absolute top-2 right-2.5 hidden h-1.5 w-1.5 rounded-full bg-[#22D3EE] lg:block"
                                />
                              )}
                            </>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* Bottom Account Identity & Sign Out */}
          <div className="shrink-0 border-t border-line p-3">
            <div
              className={`flex items-center rounded-[9px] border border-line bg-surface/75 p-2 ${
                sidebarCollapsed ? 'justify-between gap-2.5 lg:flex-col lg:gap-2 lg:p-1.5' : 'justify-between gap-2.5'
              }`}
            >
              <Link
                to="/admin/security"
                onClick={() => setSidebarOpen(false)}
                title={`${displayName} · ${roleLabel}`}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[6px] transition-opacity hover:opacity-90"
              >
                {admin?.profileImage ? (
                  <img
                    src={admin.profileImage}
                    alt={displayName}
                    className="h-8 w-8 shrink-0 rounded-[7px] object-cover"
                  />
                ) : (
                  <span className="grid h-8 w-8 shrink-0 place-content-center rounded-[7px] border border-[#22D3EE]/25 bg-[#22D3EE]/10 text-[12px] font-semibold text-accent-text">
                    {userInitials}
                  </span>
                )}
                <span className={`min-w-0 flex-1 leading-tight ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                  <span className="block truncate text-[13px] font-medium text-foreground">
                    {displayName}
                  </span>
                  <span className="block truncate text-[11.5px] text-secondary">{roleLabel}</span>
                </span>
              </Link>

              <button
                type="button"
                onClick={() => clearSession()}
                title="Sign out"
                aria-label="Sign out"
                className="grid h-8 w-8 shrink-0 place-content-center rounded-[7px] text-secondary transition-colors hover:bg-rose-500/12 hover:text-rose-400 [html[data-theme='light']_&]:hover:text-rose-600"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT SHELL + STICKY HEADER */}
        <div
          className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-out ${
            sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[248px]'
          }`}
        >
          <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            {/* Left: Sidebar Toggle + Breadcrumb */}
            <div className="flex min-w-0 items-center gap-2.5">
              {/* Mobile Sidebar Button */}
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="grid h-[38px] w-[38px] shrink-0 place-content-center rounded-[8px] border border-line bg-surface text-secondary transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-foreground lg:hidden"
              >
                <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </button>

              {/* Desktop Sidebar Collapse Toggle */}
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!sidebarCollapsed}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden h-[38px] w-[38px] shrink-0 place-content-center rounded-[8px] border border-line bg-surface text-secondary transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-foreground lg:grid"
              >
                <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M9 3v18" />
                </svg>
              </button>

              <span className="hidden h-4 w-px bg-line sm:block" aria-hidden="true" />

              {/* Breadcrumb */}
              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[14px]">
                <Link
                  to="/admin"
                  className="hidden shrink-0 font-medium text-secondary transition-colors hover:text-foreground sm:inline"
                >
                  {routeInfo.group}
                </Link>
                <span className="hidden text-secondary/45 sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="truncate font-semibold text-foreground">{pageTitle}</span>
              </nav>
            </div>

            {/* Right: Live Website, Notifications, Theme, Refresh, Account Menu */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link
                to="/"
                title="View Live Website"
                className="hidden h-[38px] items-center justify-center gap-1.5 rounded-[8px] border border-line bg-surface px-2.5 text-[13px] font-medium text-secondary transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-foreground sm:inline-flex sm:px-3.5"
              >
                <svg className="h-[15px] w-[15px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18" />
                </svg>
                <span className="hidden md:inline">Live Website</span>
                <svg className="hidden h-3 w-3 opacity-70 md:inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 17 17 7M7 7h10v10" />
                </svg>
              </Link>

              {/* Notification Center */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false)
                    setNotifOpen((v) => !v)
                  }}
                  aria-label={`Notifications (${unreadNotifications.length})`}
                  aria-expanded={notifOpen}
                  title="Notifications"
                  className="relative grid h-[38px] w-[38px] place-content-center rounded-[8px] border border-line bg-surface text-secondary transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-foreground"
                >
                  <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                  </svg>
                  {unreadNotifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-[#0B0F17] tabular-nums">
                      {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="dialog"
                    aria-label="Notifications"
                    className="absolute right-0 mt-2 w-[300px] overflow-hidden rounded-[12px] border border-line-strong bg-surface shadow-[0_18px_44px_rgba(0,0,0,0.45)] sm:w-[348px] [html[data-theme='light']_&]:shadow-[0_14px_34px_rgba(15,23,42,0.12)]"
                  >
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                      <div className="flex items-center gap-2">
                        <p className="text-[13.5px] font-semibold text-foreground">Notifications</p>
                        {unreadNotifications.length > 0 && (
                          <span className="rounded-full bg-[#22D3EE]/12 px-2 py-0.5 text-[11px] font-semibold text-accent-text tabular-nums">
                            {unreadNotifications.length}
                          </span>
                        )}
                      </div>
                      <Link
                        to="/admin/inquiries"
                        onClick={() => setNotifOpen(false)}
                        className="text-[12.5px] font-medium text-accent-text hover:underline"
                      >
                        View all
                      </Link>
                    </div>

                    {unreadNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <p className="text-[13.5px] font-medium text-foreground">All caught up</p>
                        <p className="mt-1 text-[12.5px] text-secondary">
                          No unread inquiries or upcoming follow-ups right now.
                        </p>
                      </div>
                    ) : (
                      <ul className="admin-scroll max-h-[320px] divide-y divide-line overflow-y-auto">
                        {unreadNotifications.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false)
                                navigate(`/admin/inquiries?id=${encodeURIComponent(item.inquiryId)}`)
                              }}
                              className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas-subtle/60"
                            >
                              <span
                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                  item.type === 'followup' ? 'bg-amber-400' : 'bg-[#22D3EE]'
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13.5px] font-medium text-foreground">
                                  {item.title}
                                </p>
                                <p className="truncate text-[12.5px] text-secondary">{item.subtitle}</p>
                                <p className="mt-1 text-[11.5px] text-secondary/75">
                                  {formatRelativeTime(item.time)}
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

              {/* Theme Switcher */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                className="grid h-[38px] w-[38px] place-content-center rounded-[8px] border border-line bg-surface text-secondary transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-foreground"
              >
                {theme === 'dark' ? (
                  <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                ) : (
                  <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
                title={loading ? 'Refreshing...' : 'Refresh data'}
                className="grid h-[38px] w-[38px] place-content-center rounded-[8px] border border-line bg-surface text-secondary transition-colors hover:border-line-strong hover:bg-canvas-subtle hover:text-foreground disabled:opacity-50"
              >
                <svg
                  className={`h-[16px] w-[16px] ${loading ? 'animate-spin text-accent-text' : ''}`}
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
              </button>

              {/* User Avatar & Account Dropdown */}
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false)
                    setAccountOpen((v) => !v)
                  }}
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                  className="flex h-[38px] items-center gap-2 rounded-[8px] border border-line bg-surface pl-1.5 pr-2.5 text-left transition-colors hover:border-line-strong hover:bg-canvas-subtle"
                >
                  {admin?.profileImage ? (
                    <img
                      src={admin.profileImage}
                      alt={displayName}
                      className="h-[26px] w-[26px] shrink-0 rounded-[6px] object-cover"
                    />
                  ) : (
                    <span className="grid h-[26px] w-[26px] shrink-0 place-content-center rounded-[6px] bg-[#22D3EE]/14 text-[11px] font-semibold text-accent-text">
                      {userInitials}
                    </span>
                  )}
                  <span className="hidden whitespace-nowrap text-[13px] font-medium text-foreground xl:inline">
                    {displayName}
                  </span>
                  <svg
                    className={`h-3.5 w-3.5 shrink-0 text-secondary transition-transform duration-150 ${
                      accountOpen ? 'rotate-180' : ''
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    aria-label="Account options"
                    className="absolute right-0 mt-2 w-[276px] overflow-hidden rounded-[12px] border border-line-strong bg-surface shadow-[0_18px_44px_rgba(0,0,0,0.48)] [html[data-theme='light']_&]:shadow-[0_14px_34px_rgba(15,23,42,0.12)]"
                  >
                    <div className="border-b border-line px-4 py-3.5">
                      <p className="text-[14px] font-semibold leading-snug text-foreground">
                        {displayName}
                      </p>
                      <p className="mt-0.5 truncate text-[12.5px] text-secondary">{admin?.email}</p>
                      <span className="mt-2 inline-flex items-center rounded-full border border-[#22D3EE]/25 bg-[#22D3EE]/10 px-2.5 py-0.5 text-[11.5px] font-medium text-accent-text">
                        {roleLabel}
                      </span>
                    </div>

                    <div className="p-1.5">
                      <Link
                        to="/admin/security"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13.5px] font-medium text-foreground transition-colors hover:bg-canvas-subtle"
                      >
                        <NavIcon id="security" className="h-4 w-4 text-secondary" />
                        <span>My Account & Security</span>
                      </Link>
                      {can(PERMISSIONS.SETTINGS_READ) && (
                        <Link
                          to="/admin/settings"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13.5px] font-medium text-foreground transition-colors hover:bg-canvas-subtle"
                        >
                          <NavIcon id="settings" className="h-4 w-4 text-secondary" />
                          <span>Website Settings</span>
                        </Link>
                      )}
                      <Link
                        to="/"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13.5px] font-medium text-foreground transition-colors hover:bg-canvas-subtle"
                      >
                        <svg className="h-4 w-4 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                          <polyline points="15 3 21 3 21 9" />
                          <line x1="10" y1="14" x2="21" y2="3" />
                        </svg>
                        <span>Open Live Website</span>
                      </Link>
                    </div>

                    <div className="border-t border-line p-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => clearSession()}
                        className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-[13.5px] font-medium text-rose-400 transition-colors hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-600"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                          <polyline points="16 17 21 12 16 7" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
            <Suspense
              fallback={
                <div className="space-y-6" aria-busy="true">
                  <div className="h-9 w-60 animate-pulse rounded-[8px] bg-surface" />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-[124px] animate-pulse rounded-[12px] border border-line bg-surface" />
                    ))}
                  </div>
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
                    sidebarCollapsed,
                    uploadedAssets,
                    setUploadedAssets,
                  }}
                />
              </PermissionsProvider>
            </Suspense>
          </main>
        </div>

        <AdminToast toast={banner} onDismiss={() => setBanner({ type: '', text: '' })} />
      </div>
    </>
  )
}
