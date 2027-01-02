import { Link, useOutletContext } from 'react-router-dom'
import { activityDotClass, formatAdminDate, statusBadgeClass, statusLabel } from './adminUtils.js'
import {
  PERMISSIONS,
  PermissionGuard,
  ProtectedAction,
  ViewOnlyBadge,
  usePermissions,
} from './permissions/index.js'

function MonthlyInquiriesGraph({ data = [] }) {
  const series = data.length
    ? data
    : [
        { key: 'm1', label: 'Jul', count: 0 },
        { key: 'm2', label: 'Aug', count: 0 },
        { key: 'm3', label: 'Sep', count: 0 },
        { key: 'm4', label: 'Oct', count: 0 },
        { key: 'm5', label: 'Nov', count: 0 },
        { key: 'm6', label: 'Dec', count: 0 },
      ]

  const total6m = series.reduce((sum, item) => sum + (item.count || 0), 0)
  const maxVal = Math.max(4, ...series.map((item) => item.count || 0))
  const chartW = 540
  const chartH = 190
  const padTop = 22
  const padBottom = 30
  const padX = 28
  const plotH = chartH - padTop - padBottom
  const slotW = (chartW - padX * 2) / series.length
  const barW = Math.min(38, slotW * 0.48)

  const linePoints = series
    .map((item, idx) => {
      const cx = padX + idx * slotW + slotW / 2
      const ratio = (item.count || 0) / maxVal
      const cy = padTop + plotH - ratio * plotH
      return `${cx},${cy}`
    })
    .join(' ')

  return (
    <div className="rounded-[14px] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-[17px] font-bold text-foreground">
            Monthly Inquiries Graph
          </h2>
          <p className="mt-0.5 text-[13px] text-secondary">
            Last 6 months of client inquiries
          </p>
        </div>
        <span className="rounded-md border border-line bg-canvas px-2.5 py-1 text-[12px] font-semibold tabular-nums text-accent-text">
          {total6m} total (6 mo)
        </span>
      </div>

      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          role="img"
          aria-label="Monthly client inquiries graph for the last 6 months"
          className="h-[195px] w-full min-w-[320px]"
        >
          {[0, 0.5, 1].map((ratio) => {
            const y = padTop + plotH - ratio * plotH
            const val = Math.round(maxVal * ratio)
            return (
              <g key={ratio}>
                <line
                  x1={padX}
                  x2={chartW - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeDasharray="3 4"
                />
                <text
                  x={padX - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="currentColor"
                  opacity="0.5"
                >
                  {val}
                </text>
              </g>
            )
          })}

          <polyline
            fill="none"
            stroke="#22D3EE"
            strokeWidth="2"
            strokeOpacity="0.6"
            points={linePoints}
          />

          {series.map((item, idx) => {
            const cx = padX + idx * slotW + slotW / 2
            const count = item.count || 0
            const barH = count > 0 ? Math.max(8, (count / maxVal) * plotH) : 4
            const y = padTop + plotH - barH

            return (
              <g key={item.key}>
                <rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill={count > 0 ? '#22D3EE' : 'currentColor'}
                  fillOpacity={count > 0 ? '0.88' : '0.14'}
                />
                <circle
                  cx={cx}
                  cy={padTop + plotH - (count / maxVal) * plotH}
                  r="3.5"
                  fill="#22D3EE"
                />
                <text
                  x={cx}
                  y={y - 7}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="currentColor"
                  opacity={count > 0 ? '0.95' : '0.5'}
                >
                  {count}
                </text>
                <text
                  x={cx}
                  y={chartH - 8}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="500"
                  fill="currentColor"
                  opacity="0.68"
                >
                  {item.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export default function AdminOverviewPage() {
  const { overview } = useOutletContext()
  const { can, canAny } = usePermissions()
  const stats = overview?.stats || {}
  const canReadInquiries = can(PERMISSIONS.INQUIRIES_READ)
  const canReadActivity = canAny([PERMISSIONS.SECURITY_AUDIT_LOGS, PERMISSIONS.SECURITY_OWN_HISTORY])
  const isOwnActivity = overview?.activityScope === 'own'

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <ProtectedAction permission={PERMISSIONS.PROJECTS_WRITE}>
          <Link
            to="/admin/projects?new=1"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
          >
            <span>+ Add Project</span>
          </Link>
        </ProtectedAction>
        <ProtectedAction permission={PERMISSIONS.TEAM_WRITE}>
          <Link
            to="/admin/team?new=1"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-4 text-[13.5px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
          >
            <span>+ Add Team Member</span>
          </Link>
        </ProtectedAction>
        <ProtectedAction permission={PERMISSIONS.BLOGS_WRITE}>
          <Link
            to="/admin/blogs?new=1"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-4 text-[13.5px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
          >
            <span>+ Write Blog</span>
          </Link>
        </ProtectedAction>
        <Link
          to="/"
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] border border-line bg-transparent px-4 text-[13.5px] font-medium text-secondary transition-colors hover:border-line-strong hover:bg-surface hover:text-foreground"
        >
          <span>View Website</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </section>

      {/* Core Agency KPI Cards (Authorized Metrics Only) */}
      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3">
        <PermissionGuard permission={PERMISSIONS.PROJECTS_READ}>
          <Link
            to="/admin/projects"
            className="block rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
          >
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
              Total Projects
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {stats.projectsCount ?? 0}
            </p>
            <p className="mt-1 text-[12.5px] text-secondary">
              {stats.featuredCount ?? 0} featured on site
            </p>
          </Link>
        </PermissionGuard>

        <PermissionGuard permission={PERMISSIONS.TEAM_READ}>
          <Link
            to="/admin/team"
            className="block rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
          >
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
              Total Team Members
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {stats.teamCount ?? 0}
            </p>
            <p className="mt-1 text-[12.5px] text-secondary">Verified studio profiles</p>
          </Link>
        </PermissionGuard>

        <PermissionGuard permission={PERMISSIONS.SERVICES_READ}>
          <Link
            to="/admin/services"
            className="block rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
          >
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
              Total Services
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {stats.servicesCount ?? 87}
            </p>
            <p className="mt-1 text-[12.5px] text-secondary">Across 9 categories</p>
          </Link>
        </PermissionGuard>

        <PermissionGuard permission={PERMISSIONS.INQUIRIES_READ}>
          <Link
            to="/admin/inquiries?status=new"
            className="block rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
          >
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
              New Client Inquiries
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {stats.newMessagesCount ?? 0}
            </p>
            <p className="mt-1 text-[12.5px] text-secondary">
              {stats.messagesCount ?? 0} total messages
            </p>
          </Link>

          <Link
            to="/admin/inquiries?status=won"
            className="block rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
          >
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
              Converted Clients
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {stats.convertedClientsCount ?? 0}
            </p>
            <p className="mt-1 text-[12.5px] text-secondary">Won from inquiries</p>
          </Link>
        </PermissionGuard>

        <PermissionGuard permission={PERMISSIONS.BLOGS_READ}>
          <Link
            to="/admin/blogs"
            className="block rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
          >
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
              Published Blogs
            </p>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {stats.publishedBlogsCount ?? 0}
            </p>
            <p className="mt-1 text-[12.5px] text-secondary">
              {stats.blogsCount ?? 0} total articles
            </p>
          </Link>
        </PermissionGuard>
      </section>

      {/* Monthly Inquiries Graph */}
      <PermissionGuard permission={PERMISSIONS.INQUIRIES_READ}>
        <MonthlyInquiriesGraph data={overview?.monthlyInquiries} />
      </PermissionGuard>

      {/* Bottom Split: Recent Client Messages + Recent Activities */}
      {(canReadInquiries || canReadActivity) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {canReadInquiries && (
            <section
              className={`space-y-4 rounded-[14px] border border-line bg-surface p-5 ${
                canReadActivity ? 'lg:col-span-7' : 'lg:col-span-12'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-[17px] font-bold text-foreground">
                    Recent Client Messages
                  </h2>
                  <p className="text-[12.5px] text-secondary">Latest leads submitted via website forms</p>
                </div>
                <Link
                  to="/admin/inquiries"
                  className="text-[13px] font-semibold text-accent-text hover:underline"
                >
                  View all →
                </Link>
              </div>

              {!overview?.messages?.length ? (
                <p className="rounded-[10px] border border-dashed border-line py-8 text-center text-[14px] text-secondary">
                  No client messages yet. New contact form inquiries will appear here in real time.
                </p>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {overview.messages.slice(0, 5).map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">{item.name}</p>
                        <p className="truncate text-[12.5px] text-secondary">
                          {item.service || 'General Inquiry'} · {item.email}
                        </p>
                        <p className="mt-1 line-clamp-1 text-[13px] text-secondary">
                          {item.message}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusBadgeClass(
                            item.status,
                          )}`}
                        >
                          {statusLabel(item.status)}
                        </span>
                        <Link
                          to={`/admin/inquiries?id=${encodeURIComponent(item.id)}`}
                          className="text-[13px] font-medium text-foreground hover:text-accent-text"
                        >
                          Open →
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {canReadActivity && (
            <section
              className={`space-y-4 rounded-[14px] border border-line bg-surface p-5 ${
                canReadInquiries ? 'lg:col-span-5' : 'lg:col-span-12'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-[17px] font-bold text-foreground">
                    {isOwnActivity ? 'Your Recent Activity' : 'Recent Activities'}
                  </h2>
                  {isOwnActivity && <ViewOnlyBadge label="Own Activity" />}
                </div>
                <p className="text-[12.5px] text-secondary">
                  {isOwnActivity
                    ? 'Recent actions recorded under your account'
                    : 'Live admin & workspace activity log'}
                </p>
              </div>

              {!overview?.recentActivities?.length ? (
                <p className="rounded-[10px] border border-dashed border-line py-8 text-center text-[14px] text-secondary">
                  Activity updates will appear here as you manage projects, team, blogs and inquiries.
                </p>
              ) : (
                <ol className="divide-y divide-line border-t border-line">
                  {overview.recentActivities.slice(0, 7).map((act) => (
                    <li key={act.id} className="flex items-start gap-3 py-3">
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${activityDotClass(act.category)}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold text-foreground">{act.action}</p>
                        {act.detail && (
                          <p className="truncate text-[12.5px] text-secondary">{act.detail}</p>
                        )}
                        <p className="mt-0.5 text-[11.5px] text-secondary/80">
                          {formatAdminDate(act.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
