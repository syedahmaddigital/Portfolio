import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { updateAdminPassword } from '../../api.js'
import { adminInputCls, formatAdminDate } from './adminUtils.js'

export default function AdminSettingsPage() {
  const { token, admin, overview, refreshData, notify } = useOutletContext()
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [busy, setBusy] = useState(false)

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (!token || busy) return
    if (pwdForm.newPassword.length < 8) {
      notify('error', 'New password must be at least 8 characters long.')
      return
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      notify('error', 'New password and confirmation do not match.')
      return
    }
    setBusy(true)
    try {
      await updateAdminPassword(token, {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      })
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      await refreshData()
      notify('ok', 'Admin password updated securely in MongoDB Atlas.')
    } catch (err) {
      notify('error', err.message || 'Could not update password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-5">
        <h2 className="font-display text-[18px] font-bold text-foreground">
          Account &amp; System Info
        </h2>
        <dl className="divide-y divide-line text-[14px]">
          <div className="py-3">
            <dt className="text-[12px] uppercase tracking-wider text-secondary">Admin Name</dt>
            <dd className="mt-0.5 font-semibold text-foreground">{admin?.name || 'Syed Ahmad Mohayyudin'}</dd>
          </div>
          <div className="py-3">
            <dt className="text-[12px] uppercase tracking-wider text-secondary">Admin Email</dt>
            <dd className="mt-0.5 font-semibold text-foreground">{admin?.email || 'syedahmaddigital@gmail.com'}</dd>
          </div>
          <div className="py-3">
            <dt className="text-[12px] uppercase tracking-wider text-secondary">Last Login</dt>
            <dd className="mt-0.5 text-foreground">{formatAdminDate(admin?.lastLoginAt)}</dd>
          </div>
          <div className="py-3">
            <dt className="text-[12px] uppercase tracking-wider text-secondary">MongoDB Atlas</dt>
            <dd className="mt-0.5 font-semibold text-accent-text">
              {overview?.system?.db || 'connected'} ({overview?.system?.database || 'syed_ahmad_digital'})
            </dd>
          </div>
          <div className="py-3">
            <dt className="text-[12px] uppercase tracking-wider text-secondary">Cloudinary</dt>
            <dd className="mt-0.5 font-semibold text-foreground">
              {overview?.system?.cloudinary === 'configured' ? 'Configured' : 'Not Configured'}
            </dd>
          </div>
        </dl>
      </div>

      <form
        onSubmit={handlePasswordChange}
        className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-7"
      >
        <div>
          <h2 className="font-display text-[18px] font-bold text-foreground">
            Update Admin Password
          </h2>
          <p className="mt-1 text-[13.5px] text-secondary">
            Passwords are salted and hashed with scrypt before saving to MongoDB Atlas.
          </p>
        </div>

        <div>
          <label htmlFor="pwd-current" className="mb-1 block text-[13px] font-medium text-foreground">
            Current Password
          </label>
          <input
            id="pwd-current"
            type="password"
            required
            value={pwdForm.currentPassword}
            onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
            className={adminInputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pwd-new" className="mb-1 block text-[13px] font-medium text-foreground">
              New Password (min 8 chars)
            </label>
            <input
              id="pwd-new"
              type="password"
              required
              minLength={8}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
              className={adminInputCls}
            />
          </div>
          <div>
            <label htmlFor="pwd-confirm" className="mb-1 block text-[13px] font-medium text-foreground">
              Confirm New Password
            </label>
            <input
              id="pwd-confirm"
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
          disabled={busy}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
        >
          {busy ? 'Updating...' : 'Save New Password'}
        </button>
      </form>
    </div>
  )
}
