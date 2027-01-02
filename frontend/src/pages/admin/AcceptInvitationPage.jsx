import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { acceptInvitation, fetchInvitationDetails } from '../../api.js'
import SEO from '../../components/ui/SEO.jsx'
import { getRoleLabel } from '../../config/rbac.js'
import { brand } from '../../data.js'
import { broadcastSiteSync } from '../../services/adminCmsApi.js'
import { adminInputCls } from './adminUtils.js'
import { ROLE_BADGE_STYLES, passwordStrength } from './security/securityHelpers.js'

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    )
  }
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function AcceptInvitationPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = (searchParams.get('token') || '').trim()

  const [loading, setLoading] = useState(Boolean(token))
  const [invitation, setInvitation] = useState(null)
  const [loadError, setLoadError] = useState(() =>
    token ? '' : 'Missing invitation token. Please use the exact link from your invitation email.',
  )

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    document.body.classList.add('admin-shell')
    return () => {
      document.body.classList.remove('admin-shell')
    }
  }, [])

  useEffect(() => {
    if (!token) return undefined
    let active = true
    fetchInvitationDetails(token)
      .then((res) => {
        if (!active) return
        setInvitation(res.invitation || null)
        setLoadError('')
      })
      .catch((err) => {
        if (!active) return
        setInvitation(null)
        setLoadError(err.message || 'This invitation link is invalid, expired, or has already been used.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const strength = useMemo(() => passwordStrength(password), [password])
  const checks = useMemo(
    () => [
      { label: 'At least 8 characters', ok: password.length >= 8 },
      { label: 'Upper & lowercase letters', ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
      { label: 'Includes a number', ok: /\d/.test(password) },
      { label: 'Includes a symbol', ok: /[^A-Za-z0-9]/.test(password) },
    ],
    [password],
  )

  const handleActivate = async (e) => {
    e.preventDefault()
    if (submitting || !token) return
    setSubmitError('')

    if (password.length < 8) {
      setSubmitError('Please create a password with at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match. Please re-enter to confirm.')
      return
    }

    setSubmitting(true)
    try {
      const res = await acceptInvitation({ token, password })
      broadcastSiteSync('sa-security-sync')
      const email = res.email || invitation?.email || ''
      // Redirect cleanly to the existing admin login page so the employee signs in manually
      navigate(`/admin?activated=1${email ? `&email=${encodeURIComponent(email)}` : ''}`, {
        replace: true,
      })
    } catch (err) {
      setSubmitError(err.message || 'Could not activate your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <SEO title="Activate Your Account" path="/admin/accept-invitation" noIndex />

      <div className="admin-shell flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-foreground sm:py-14">
        <div className="w-full max-w-[460px] space-y-6 rounded-[14px] border border-line bg-surface p-6 shadow-[0_24px_64px_rgba(0,0,0,0.4)] sm:p-8 [html[data-theme='light']_&]:shadow-[0_16px_44px_rgba(9,9,11,0.08)]">
          {/* Header Brand */}
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img
                src={brand.logo}
                alt=""
                aria-hidden="true"
                width="36"
                height="36"
                className="h-9 w-9 object-contain"
              />
              <span className="leading-tight">
                <span className="block font-display text-[15.5px] font-bold text-foreground">
                  {brand.name}
                </span>
                <span className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-accent-text">
                  Account Activation
                </span>
              </span>
            </Link>
            <Link to="/admin" className="text-[12.5px] font-medium text-secondary hover:text-foreground">
              Sign In →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 py-6" aria-busy="true" aria-label="Verifying invitation">
              <div className="h-6 w-2/3 animate-pulse rounded bg-canvas" />
              <div className="h-4 w-full animate-pulse rounded bg-canvas" />
              <div className="h-24 w-full animate-pulse rounded-[12px] bg-canvas" />
            </div>
          ) : loadError || !invitation ? (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h1 className="font-display text-2xl font-extrabold tracking-[-0.025em] text-foreground">
                  Invitation Unavailable
                </h1>
                <p className="text-[14px] leading-relaxed text-secondary">
                  {loadError || 'This invitation link is no longer valid.'}
                </p>
              </div>
              <div
                role="alert"
                className="rounded-[11px] border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-300 [html[data-theme='light']_&]:text-rose-800"
              >
                Invitation links expire after 24 hours and can only be used once. Contact the Super Admin if you need a fresh invitation.
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/admin"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2]"
                >
                  Go to Admin Sign In
                </Link>
                <Link
                  to="/"
                  className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] border border-line-strong px-4 text-[13.5px] font-medium text-foreground hover:bg-canvas"
                >
                  Website
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Welcome Heading & Recipient Details */}
              <div className="space-y-1.5">
                <h1 className="font-display text-[22px] font-extrabold tracking-[-0.025em] text-foreground sm:text-2xl">
                  Welcome, {invitation.fullName}
                </h1>
                <p className="text-[13.5px] leading-relaxed text-secondary">
                  {invitation.invitedByName} invited you to join the Syed Ahmad Digital management dashboard. Create your password below to activate your account.
                </p>
              </div>

              {/* Invitation Summary Card */}
              <div className="space-y-3 rounded-[12px] border border-line bg-canvas/65 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-secondary">
                      Recipient
                    </p>
                    <p className="mt-0.5 font-display text-[14.5px] font-bold text-foreground">
                      {invitation.fullName}
                    </p>
                    {invitation.jobTitle && (
                      <p className="text-[12px] text-secondary">{invitation.jobTitle}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-secondary">
                      Assigned Role
                    </p>
                    <span
                      className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        ROLE_BADGE_STYLES[invitation.role] || ''
                      }`}
                    >
                      {invitation.roleName || getRoleLabel(invitation.role)}
                    </span>
                  </div>
                </div>

                {invitation.welcomeMessage && (
                  <blockquote className="rounded-[9px] border-l-2 border-brand bg-surface/75 px-3 py-2 text-[12.5px] leading-relaxed text-secondary">
                    “{invitation.welcomeMessage}”
                  </blockquote>
                )}
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-[10px] border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300 [html[data-theme='light']_&]:text-rose-800"
                >
                  {submitError}
                </div>
              )}

              {/* Password Setup Form */}
              <form onSubmit={handleActivate} noValidate className="space-y-4">
                <div>
                  <label htmlFor="act-email" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Invited Email
                  </label>
                  <input
                    id="act-email"
                    type="email"
                    readOnly
                    value={invitation.email}
                    className={`${adminInputCls} cursor-not-allowed opacity-75`}
                  />
                </div>

                <div>
                  <label htmlFor="act-pwd" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Create Password *
                  </label>
                  <div className="relative">
                    <input
                      id="act-pwd"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Create a strong password (min 8 chars)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${adminInputCls} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-content-center rounded-[7px] text-secondary hover:text-foreground"
                    >
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                </div>

                {/* Password Strength Indicator */}
                {password && (
                  <div className="space-y-2 rounded-[10px] border border-line bg-canvas/50 p-3">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-secondary">Password strength</span>
                      <span className="font-semibold text-foreground">{strength.label}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className={`h-full transition-all duration-300 ${strength.bar}`}
                        style={{ width: `${strength.pct}%` }}
                      />
                    </div>
                    <ul className="grid grid-cols-2 gap-1 pt-0.5 text-[11.5px]">
                      {checks.map((c) => (
                        <li
                          key={c.label}
                          className={
                            c.ok
                              ? 'text-emerald-400 [html[data-theme="light"]_&]:text-emerald-700'
                              : 'text-secondary'
                          }
                        >
                          {c.ok ? '✓' : '○'} {c.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <label htmlFor="act-confirm" className="mb-1.5 block text-[12.5px] font-medium text-foreground">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <input
                      id="act-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`${adminInputCls} pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                      className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-content-center rounded-[7px] text-secondary hover:text-foreground"
                    >
                      <EyeIcon open={showConfirm} />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2] disabled:opacity-55"
                >
                  {submitting ? 'Activating Account...' : 'Activate Account'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
