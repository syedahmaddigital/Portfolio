import { ACCOUNT_STATUSES, ROLES } from '../../../config/rbac.js'
import { adminInputCls, formatAdminDate } from '../adminUtils.js'
import {
  PERMISSIONS,
  PermissionGuard,
  ProtectedAction,
  ViewOnlyBadge,
  usePermissions,
} from '../permissions/index.js'
import { DatabaseIcon } from './SecurityIcons.jsx'

export default function DatabaseTab({
  dbStatus,
  healthResult,
  healthBusy,
  onRetryHealthCheck,
  secSettings,
  setSecSettings,
  secSettingsBusy,
  onSaveGlobalSettings,
  backupSummary,
  totalBackupRecords,
  backupBusy,
  onDownloadBackup,
}) {
  const { isSuperAdmin } = usePermissions()
  const isConnected = healthResult ? Boolean(healthResult.connected) : Boolean(dbStatus?.connected)
  const lastCheck =
    healthResult?.lastSuccessfulHealthCheck ||
    healthResult?.checkedAt ||
    dbStatus?.lastSuccessfulHealthCheck ||
    null
  const diagnostics = healthResult?.diagnostics || dbStatus?.diagnostics || {}

  return (
    <div className="space-y-6">
      {/* Safe Database Health & Diagnostics Card (SUPER_ADMIN & CO_FOUNDER) */}
      <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-content-center rounded-[10px] border border-line bg-canvas text-accent-text">
              <DatabaseIcon className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-[17px] font-bold text-foreground">
                  Database Health &amp; Safe Diagnostics
                </h3>
                {!isSuperAdmin && <ViewOnlyBadge label="Read-Only Diagnostics" />}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    isConnected
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                      : 'border-rose-400/35 bg-rose-500/10 text-rose-300 [html[data-theme="light"]_&]:text-rose-700'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isConnected ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}
                  />
                  <span>{isConnected ? 'Connected' : 'Offline'}</span>
                </span>
              </div>
              <p className="mt-0.5 text-[13px] text-secondary">
                Approved non-destructive connectivity status and safe diagnostics. Connection strings, passwords, keys, and raw server errors are never exposed.
              </p>
            </div>
          </div>

          <ProtectedAction permission={PERMISSIONS.DB_HEALTH_CHECK}>
            <button
              type="button"
              disabled={healthBusy}
              onClick={onRetryHealthCheck}
              className="min-h-[40px] shrink-0 rounded-[9px] bg-brand px-4 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {healthBusy ? 'Checking Health...' : 'Retry Health Check'}
            </button>
          </ProtectedAction>
        </div>

        {/* Safe Connection Diagnostics Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[11px] border border-line bg-canvas/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Connection Status
            </p>
            <p className="mt-1 font-display text-[15px] font-bold text-foreground">
              {isConnected ? 'Healthy & Reachable' : 'Connection Unavailable'}
            </p>
          </div>

          <div className="rounded-[11px] border border-line bg-canvas/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Last Successful Health Check
            </p>
            <p className="mt-1 text-[13px] font-semibold text-foreground tabular-nums">
              {lastCheck ? formatAdminDate(lastCheck) : 'Not run yet'}
            </p>
          </div>

          <div className="rounded-[11px] border border-line bg-canvas/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Engine &amp; Transport
            </p>
            <p className="mt-1 text-[13px] font-semibold text-foreground">
              {diagnostics.engine || 'MongoDB'} · {diagnostics.tlsEncrypted !== false ? 'TLS Encrypted' : 'Standard'}
            </p>
          </div>

          <div className="rounded-[11px] border border-line bg-canvas/60 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Diagnostic Safeguards
            </p>
            <p className="mt-1 text-[13px] font-semibold text-emerald-300 [html[data-theme='light']_&]:text-emerald-800">
              {healthResult?.latencyMs
                ? `Read-Only · ${healthResult.latencyMs} ms ping`
                : 'Read-Only · Zero Credentials'}
            </p>
          </div>
        </div>

        {/* Read-only Collection Counts from Latest Health Check */}
        {healthResult?.collections && (
          <div className="space-y-2.5 rounded-[12px] border border-line bg-canvas/45 p-4">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">
              Verified Collection Counts (Non-Destructive Read)
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {Object.entries(healthResult.collections).map(([key, count]) => (
                <div key={key} className="rounded-[9px] border border-line bg-surface p-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-secondary">
                    {key.replace(/([A-Z])/g, ' $1')}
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

      {/* SUPER_ADMIN ONLY: Global Security & Invitation Policies */}
      <PermissionGuard permission={PERMISSIONS.SECURITY_MANAGE_GLOBAL}>
        {secSettings && (
          <form
            onSubmit={onSaveGlobalSettings}
            className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6"
          >
            <div>
              <h3 className="font-display text-[17px] font-bold text-foreground">
                Global Security &amp; Invitation Policies
              </h3>
              <p className="mt-0.5 text-[13px] text-secondary">
                Restricted strictly to Super Admin. Controls invitation policies and session defaults across the agency dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[11px] border border-line bg-canvas/60 p-4">
                <div>
                  <p className="text-[13.5px] font-semibold text-foreground">Allow User Invitations</p>
                  <p className="text-[12px] text-secondary">
                    Enable sending invitations for Co-Founder or Team Member accounts
                  </p>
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
                  <p className="text-[13.5px] font-semibold text-foreground">
                    Recommend 2FA for Co-Founders
                  </p>
                  <p className="text-[12px] text-secondary">
                    Flag Co-Founder accounts without authenticator 2FA
                  </p>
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
                  value={secSettings.defaultInviteStatus || ACCOUNT_STATUSES.PENDING}
                  onChange={(e) =>
                    setSecSettings((s) => ({ ...s, defaultInviteStatus: e.target.value }))
                  }
                  className={adminInputCls}
                >
                  <option value={ACCOUNT_STATUSES.PENDING}>Pending (Accept Invite)</option>
                  <option value={ACCOUNT_STATUSES.ACTIVE}>Active</option>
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
      </PermissionGuard>

      {/* SUPER_ADMIN ONLY: Full JSON Database Snapshot Backup */}
      <PermissionGuard permission={PERMISSIONS.BACKUPS_EXPORT}>
        {backupSummary && (
          <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-[17px] font-bold text-foreground">
                  Full Database Snapshot ({totalBackupRecords} Records)
                </h3>
                <p className="mt-0.5 text-[13px] text-secondary">
                  Export a JSON archive of site settings, projects, services, team, blogs, inquiries, and media metadata. Password hashes and 2FA secrets are excluded.
                </p>
              </div>
              <button
                type="button"
                disabled={backupBusy || !isSuperAdmin}
                onClick={onDownloadBackup}
                className="min-h-[42px] shrink-0 rounded-[10px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
              >
                {backupBusy ? 'Preparing Backup...' : 'Download JSON Backup ↓'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(backupSummary).map(([key, count]) => (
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
      </PermissionGuard>
    </div>
  )
}
