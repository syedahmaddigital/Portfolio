import { usePermissions } from './usePermissions.js'

function checkAccess(perms, { permission, anyOf, allOf, allow }) {
  if (typeof allow === 'boolean') return allow
  if (permission) return perms.can(permission)
  if (Array.isArray(anyOf) && anyOf.length) return perms.canAny(anyOf)
  if (Array.isArray(allOf) && allOf.length) return perms.canAll(allOf)
  return false
}

/**
 * Subtle consistent badge shown on read-only sections and tables.
 */
export function ViewOnlyBadge({ label = 'View Only', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-canvas px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-secondary ${className}`}
    >
      <svg
        className="h-3 w-3 shrink-0 opacity-80"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
      <span>{label}</span>
    </span>
  )
}

/**
 * Completely removes unauthorized UI from the DOM (never hides via CSS).
 */
export function PermissionGuard({ permission, anyOf, allOf, allow, fallback = null, children }) {
  const perms = usePermissions()
  const authorized = checkAccess(perms, { permission, anyOf, allOf, allow })
  return authorized ? children : fallback
}

/**
 * Protects buttons, dropdown items, bulk actions, and mutation controls.
 * Completely omits the element when the user lacks the required permission.
 */
export function ProtectedAction({ permission, anyOf, allOf, allow, fallback = null, children }) {
  const perms = usePermissions()
  const authorized = checkAccess(perms, { permission, anyOf, allOf, allow })
  return authorized ? children : fallback
}

/**
 * Renders editable controls (`children`) when the user has edit permission,
 * or renders clean read-only content (`readOnly`) with a subtle "View Only" badge.
 */
export function ReadOnlySection({
  permission,
  anyOf,
  allOf,
  allow,
  title,
  description,
  badgeLabel = 'View Only',
  headerRight = null,
  readOnly = null,
  className = 'space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6',
  children,
}) {
  const perms = usePermissions()
  const canEdit = checkAccess(perms, { permission, anyOf, allOf, allow })

  return (
    <section className={className}>
      {(title || description || !canEdit || headerRight) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-[16.5px] font-bold text-foreground">{title}</h3>
                {!canEdit && <ViewOnlyBadge label={badgeLabel} />}
              </div>
            )}
            {description && (
              <p className="mt-0.5 text-[12.5px] text-secondary">{description}</p>
            )}
          </div>
          {canEdit ? headerRight : !title ? <ViewOnlyBadge label={badgeLabel} /> : null}
        </div>
      )}

      {canEdit ? children : readOnly}
    </section>
  )
}

/**
 * Clean read-only field presentation that replaces disabled text inputs.
 */
export function ReadOnlyField({ label, value, href = '', mono = false, emptyText = 'Not set' }) {
  const display = typeof value === 'string' ? value.trim() : value
  return (
    <div className="rounded-[10px] border border-line bg-canvas/55 px-3.5 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">{label}</p>
      {display ? (
        href ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className={`mt-1 inline-flex max-w-full items-center gap-1 truncate text-[13.5px] font-medium text-accent-text hover:underline ${
              mono ? 'font-mono text-[12.5px]' : ''
            }`}
          >
            <span className="truncate">{display}</span>
            <span aria-hidden="true">↗</span>
          </a>
        ) : (
          <p
            className={`mt-1 break-words text-[13.5px] font-medium text-foreground ${
              mono ? 'font-mono text-[12.5px]' : ''
            }`}
          >
            {display}
          </p>
        )
      ) : (
        <p className="mt-1 text-[13px] italic text-secondary/75">{emptyText}</p>
      )}
    </div>
  )
}
