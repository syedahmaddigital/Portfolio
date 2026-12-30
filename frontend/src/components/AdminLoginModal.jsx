import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  deleteAdminInquiry,
  fetchAdminOverview,
  fetchAdminProfile,
  loginAdmin,
} from '../api.js'
import { brand } from '../data.js'
import { pauseScroll, resumeScroll } from '../lib/scroll.js'

const TOKEN_KEY = 'sa-admin-token'

function LockGlyph({ unlocked = false, className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      {unlocked ? (
        <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
      ) : (
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      )}
    </svg>
  )
}

function EyeIcon({ visible = false }) {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {visible ? (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <path d="m1 1 22 22" />
        </>
      ) : (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  )
}

function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export default function AdminLoginModal({ open, onClose, onAuthChange }) {
  const emailInputRef = useRef(null)
  const [token, setToken] = useState(() => {
    if (typeof window === 'undefined') return ''
    return window.sessionStorage.getItem(TOKEN_KEY) || ''
  })
  const [admin, setAdmin] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [overview, setOverview] = useState(null)
  const [loadingInbox, setLoadingInbox] = useState(false)
  const [deletingId, setDeletingId] = useState('')

  const clearSession = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(TOKEN_KEY)
    }
    setToken('')
    setAdmin(null)
    setOverview(null)
    onAuthChange?.(false)
  }, [onAuthChange])

  const loadDashboard = useCallback(
    async (activeToken) => {
      if (!activeToken) return
      setLoadingInbox(true)
      setError('')
      try {
        const [profileRes, overviewRes] = await Promise.all([
          fetchAdminProfile(activeToken),
          fetchAdminOverview(activeToken),
        ])
        setAdmin(profileRes.admin)
        setOverview(overviewRes)
        onAuthChange?.(true)
      } catch (err) {
        if (err.message?.toLowerCase().includes('session') || err.message?.toLowerCase().includes('authentication')) {
          clearSession()
        } else {
          setError(err.message || 'Could not load admin dashboard.')
        }
      } finally {
        setLoadingInbox(false)
      }
    },
    [clearSession, onAuthChange],
  )

  useEffect(() => {
    if (!open) return undefined
    document.body.style.overflow = 'hidden'
    pauseScroll()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)

    let alive = true
    if (token) {
      Promise.all([fetchAdminProfile(token), fetchAdminOverview(token)])
        .then(([profileRes, overviewRes]) => {
          if (!alive) return
          setAdmin(profileRes.admin)
          setOverview(overviewRes)
          onAuthChange?.(true)
        })
        .catch((err) => {
          if (!alive) return
          if (
            err.message?.toLowerCase().includes('session') ||
            err.message?.toLowerCase().includes('authentication')
          ) {
            clearSession()
          } else {
            setError(err.message || 'Could not load admin dashboard.')
          }
        })
    } else {
      window.setTimeout(() => emailInputRef.current?.focus(), 60)
    }

    return () => {
      alive = false
      document.body.style.overflow = ''
      resumeScroll()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, token, onClose, clearSession, onAuthChange])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password) {
      setError('Please enter both your email address and password.')
      return
    }

    setBusy(true)
    try {
      const data = await loginAdmin({ email: cleanEmail, password })
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(TOKEN_KEY, data.token)
      }
      setToken(data.token)
      setAdmin(data.admin)
      setPassword('')
      onAuthChange?.(true)
      await loadDashboard(data.token)
    } catch (err) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteInquiry = async (id) => {
    if (!token || deletingId) return
    setDeletingId(id)
    setError('')
    try {
      await deleteAdminInquiry(token, id)
      setOverview((prev) => {
        if (!prev) return prev
        const nextMessages = prev.messages.filter((m) => m.id !== id)
        return {
          ...prev,
          stats: {
            ...prev.stats,
            messagesCount: Math.max(0, (prev.stats?.messagesCount || 1) - 1),
          },
          messages: nextMessages,
        }
      })
    } catch (err) {
      setError(err.message || 'Could not delete inquiry.')
    } finally {
      setDeletingId('')
    }
  }

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#080F1C]/82 p-4 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative max-h-[88vh] w-full overflow-y-auto rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_32px_90px_rgba(0,0,0,0.55)] ${
          admin ? 'max-w-3xl' : 'max-w-md'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-content-center rounded-[9px] border border-line bg-surface text-accent-text">
              <LockGlyph unlocked={Boolean(admin)} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                {admin ? 'Admin Console' : 'Restricted Access'}
              </p>
              <h2
                id="admin-modal-title"
                className="truncate font-display text-[18px] font-bold tracking-[-0.02em] text-foreground"
              >
                {admin ? brand.name : 'Admin Sign In'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin panel"
            className="grid h-10 w-10 shrink-0 place-content-center rounded-[9px] border border-line text-secondary transition-colors hover:border-line-strong hover:bg-surface hover:text-foreground"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[10px] border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-[13.5px] leading-snug text-rose-300 [html[data-theme='light']_&]:text-rose-800"
            >
              {error}
            </div>
          )}

          {!admin ? (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <p className="text-[14px] leading-relaxed text-secondary">
                Sign in with your agency administrator account to view client inquiries stored in MongoDB Atlas.
              </p>

              <div>
                <label
                  htmlFor="admin-login-email"
                  className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                >
                  Admin Email
                </label>
                <input
                  ref={emailInputRef}
                  id="admin-login-email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="syedahmaddigital@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-[46px] w-full rounded-[10px] border border-line-strong bg-surface px-3.5 text-[16px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-secondary/65 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)] lg:text-[15px]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="mb-1.5 block text-[13.5px] font-medium text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-[46px] w-full rounded-[10px] border border-line-strong bg-surface pr-11 pl-3.5 text-[16px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-secondary/65 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)] lg:text-[15px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-content-center rounded-[8px] text-secondary transition-colors hover:text-foreground"
                  >
                    <EyeIcon visible={showPassword} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                aria-busy={busy}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2] disabled:cursor-not-allowed disabled:opacity-55"
              >
                <span>{busy ? 'Signing In...' : 'Sign In'}</span>
                <span aria-hidden="true">↗</span>
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Signed-In Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface p-3.5 sm:p-4">
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-semibold text-foreground">
                    {admin.name}
                  </p>
                  <p className="truncate text-[12.5px] text-secondary">{admin.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadDashboard(token)}
                    disabled={loadingInbox}
                    className="min-h-[38px] rounded-[8px] border border-line-strong px-3 text-[13px] font-medium text-foreground transition-colors hover:border-foreground disabled:opacity-50"
                  >
                    {loadingInbox ? 'Refreshing...' : 'Refresh'}
                  </button>
                  <button
                    type="button"
                    onClick={clearSession}
                    className="min-h-[38px] rounded-[8px] border border-line-strong px-3 text-[13px] font-medium text-secondary transition-colors hover:border-rose-400/60 hover:text-rose-400"
                  >
                    Sign Out
                  </button>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[12px] border border-line bg-surface p-3.5">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                    Inquiries
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
                    {overview?.stats?.messagesCount ?? 0}
                  </p>
                </div>
                <div className="rounded-[12px] border border-line bg-surface p-3.5">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                    DB Projects
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
                    {overview?.stats?.projectsCount ?? 0}
                  </p>
                </div>
              </div>

              {/* Inquiries List */}
              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                  Recent Client Inquiries
                </h3>

                {loadingInbox && !overview ? (
                  <p className="py-6 text-center text-[14px] text-secondary">
                    Loading inquiries from MongoDB Atlas...
                  </p>
                ) : !overview?.messages?.length ? (
                  <div className="rounded-[12px] border border-line bg-surface p-5 text-center text-[14px] text-secondary">
                    No client inquiries stored in MongoDB yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-line rounded-[12px] border border-line bg-surface">
                    {overview.messages.map((item) => (
                      <li key={item.id} className="space-y-2 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display text-[15px] font-bold text-foreground">
                              {item.name}
                              {item.company ? (
                                <span className="font-normal text-secondary"> · {item.company}</span>
                              ) : null}
                            </p>
                            <p className="text-[12.5px] text-secondary">
                              {item.email}
                              {item.phone ? ` · ${item.phone}` : ''}
                              {item.service ? ` · ${item.service}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 text-[12px] text-secondary">
                            <span>{formatDate(item.createdAt)}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteInquiry(item.id)}
                              disabled={deletingId === item.id}
                              className="font-medium text-rose-400 transition-colors hover:underline disabled:opacity-50 [html[data-theme='light']_&]:text-rose-700"
                            >
                              {deletingId === item.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </div>
                        <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-foreground/90">
                          {item.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
