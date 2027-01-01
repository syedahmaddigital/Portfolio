import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  completePasswordReset,
  loginAdmin,
  requestPasswordReset,
  verifyAdmin2FA,
} from '../api.js'
import { brand } from '../data.js'
import { pauseScroll, resumeScroll } from '../lib/scroll.js'

const TOKEN_KEY = 'sa-admin-token'

function LockGlyph({ className = 'h-4 w-4' }) {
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
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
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

const inputCls =
  'h-[46px] w-full rounded-[10px] border border-line-strong bg-surface px-3.5 text-[16px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-secondary/65 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)] lg:text-[15px]'

export default function AdminLoginModal({ open, onClose, onAuthChange }) {
  const navigate = useNavigate()
  const emailInputRef = useRef(null)

  const [step, setStep] = useState('login') // 'login' | '2fa' | 'forgot' | 'reset'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [tempToken, setTempToken] = useState('')
  const [twoFaCode, setTwoFaCode] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!open) return undefined
    document.body.style.overflow = 'hidden'
    pauseScroll()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    window.setTimeout(() => emailInputRef.current?.focus(), 60)

    return () => {
      document.body.style.overflow = ''
      resumeScroll()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  const finishAuth = (token) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(TOKEN_KEY, token)
    }
    setPassword('')
    setTwoFaCode('')
    setTempToken('')
    setStep('login')
    onAuthChange?.(true)
    onClose()
    navigate('/admin')
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setNotice('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !password) {
      setError('Please enter both your email address and password.')
      return
    }

    setBusy(true)
    try {
      const data = await loginAdmin({ email: cleanEmail, password })
      if (data.requires2FA && data.tempToken) {
        setTempToken(data.tempToken)
        setStep('2fa')
      } else {
        finishAuth(data.token)
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setBusy(false)
    }
  }

  const handle2FASubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const data = await verifyAdmin2FA({ tempToken, code: twoFaCode.trim() })
      finishAuth(data.token)
    } catch (err) {
      setError(err.message || 'Invalid 2FA verification code.')
    } finally {
      setBusy(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const res = await requestPasswordReset(email.trim().toLowerCase())
      setNotice(res.message || 'Recovery code generated.')
      setStep('reset')
    } catch (err) {
      setError(err.message || 'Could not request recovery code.')
    } finally {
      setBusy(false)
    }
  }

  const handleResetSubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const res = await completePasswordReset({
        email: email.trim().toLowerCase(),
        code: resetCode.trim(),
        newPassword,
      })
      setNotice(res.message || 'Password updated! Please sign in.')
      setResetCode('')
      setNewPassword('')
      setPassword('')
      setStep('login')
    } catch (err) {
      setError(err.message || 'Could not reset password.')
    } finally {
      setBusy(false)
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
        className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_32px_90px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-content-center rounded-[9px] border border-line bg-surface text-accent-text">
              <LockGlyph className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                {step === '2fa' ? '2FA Verification' : step === 'login' ? 'Restricted Access' : 'Password Recovery'}
              </p>
              <h2
                id="admin-modal-title"
                className="truncate font-display text-[18px] font-bold tracking-[-0.02em] text-foreground"
              >
                {brand.name} Admin
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin sign in"
            className="grid h-10 w-10 shrink-0 place-content-center rounded-[9px] border border-line text-secondary transition-colors hover:border-line-strong hover:bg-surface hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[10px] border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-[13.5px] leading-snug text-rose-300 [html[data-theme='light']_&]:text-rose-800"
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mb-4 rounded-[10px] border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-[13.5px] leading-snug text-emerald-300 [html[data-theme='light']_&]:text-emerald-800"
            >
              {notice}
            </div>
          )}

          {step === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <p className="text-[14px] leading-relaxed text-secondary">
                Sign in with your administrator credentials to open the agency dashboard.
              </p>

              <div>
                <label htmlFor="admin-login-email" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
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
                  className={inputCls}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="admin-login-password" className="text-[13.5px] font-medium text-foreground">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('')
                      setNotice('')
                      setStep('forgot')
                    }}
                    className="text-[12.5px] font-medium text-accent-text hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputCls} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-content-center rounded-[8px] text-secondary hover:text-foreground"
                  >
                    <EyeIcon visible={showPassword} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                <span>{busy ? 'Signing In...' : 'Sign In to Dashboard ↗'}</span>
              </button>
            </form>
          )}

          {step === '2fa' && (
            <form onSubmit={handle2FASubmit} className="space-y-4">
              <p className="text-[14px] leading-relaxed text-secondary">
                Enter the 6-digit code from your authenticator app or one of your saved backup codes.
              </p>
              <div>
                <label htmlFor="admin-2fa-code" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
                  Verification Code
                </label>
                <input
                  id="admin-2fa-code"
                  type="text"
                  required
                  autoFocus
                  placeholder="123456 or backup code"
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                  className={inputCls}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {busy ? 'Verifying...' : 'Verify & Open Dashboard'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('login')
                  setTwoFaCode('')
                  setError('')
                }}
                className="w-full text-center text-[13px] text-secondary hover:text-foreground"
              >
                ← Back to sign in
              </button>
            </form>
          )}

          {step === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <p className="text-[14px] leading-relaxed text-secondary">
                Enter your admin email to generate a 15-minute 6-digit password recovery code.
              </p>
              <div>
                <label htmlFor="admin-forgot-email" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
                  Admin Email
                </label>
                <input
                  id="admin-forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="syedahmaddigital@gmail.com"
                  className={inputCls}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {busy ? 'Generating Code...' : 'Request Recovery Code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('login')
                  setError('')
                }}
                className="w-full text-center text-[13px] text-secondary hover:text-foreground"
              >
                ← Back to sign in
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-reset-code" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
                  6-Digit Recovery Code
                </label>
                <input
                  id="admin-reset-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit code"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="admin-reset-pwd" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
                  New Password (min 8 chars)
                </label>
                <input
                  id="admin-reset-pwd"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className={inputCls}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {busy ? 'Resetting Password...' : 'Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('login')
                  setError('')
                }}
                className="w-full text-center text-[13px] text-secondary hover:text-foreground"
              >
                ← Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
