// Centralized Role-Based Access Control (RBAC) configuration.
// Mirrored identically in frontend/src/config/rbac.js.
// Deny-by-default: any unknown or missing role receives zero permissions.
//
// Strictly three fixed dashboard authorization roles:
//   1. SUPER_ADMIN  — Full authorized access + sole permanent deletion / governance authority
//   2. CO_FOUNDER   — Full operations, website settings, basic Team Member profile edit, DB health check (no permanent delete / no user governance)
//   3. TEAM_MEMBER  — Content creation/editing/publishing, inquiries, media upload/edit, read-only settings, My Account, own history & limited directory (no delete / no settings write)

export const ROLES = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  CO_FOUNDER: 'CO_FOUNDER',
  TEAM_MEMBER: 'TEAM_MEMBER',
})

export const ROLE_LIST = Object.freeze([
  ROLES.SUPER_ADMIN,
  ROLES.CO_FOUNDER,
  ROLES.TEAM_MEMBER,
])

export const ACCOUNT_STATUSES = Object.freeze({
  PENDING: 'Pending',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  DISABLED: 'Disabled',
})

export const ACCOUNT_STATUS_LIST = Object.freeze([
  ACCOUNT_STATUSES.PENDING,
  ACCOUNT_STATUSES.ACTIVE,
  ACCOUNT_STATUSES.SUSPENDED,
  ACCOUNT_STATUSES.DISABLED,
])

export const PERMISSIONS = Object.freeze({
  DASHBOARD_VIEW: 'dashboard:view',

  INQUIRIES_READ: 'inquiries:read',
  INQUIRIES_MANAGE: 'inquiries:manage',
  INQUIRIES_DELETE: 'inquiries:delete', // SUPER_ADMIN ONLY

  PROJECTS_READ: 'projects:read',
  PROJECTS_WRITE: 'projects:write',
  PROJECTS_PUBLISH: 'projects:publish',
  PROJECTS_REORDER: 'projects:reorder',
  PROJECTS_FEATURE: 'projects:feature',
  PROJECTS_ARCHIVE: 'projects:archive', // SUPER_ADMIN ONLY
  PROJECTS_DELETE: 'projects:delete',   // SUPER_ADMIN ONLY

  SERVICES_READ: 'services:read',
  SERVICES_WRITE: 'services:write',
  SERVICES_DELETE: 'services:delete',   // SUPER_ADMIN ONLY

  INDUSTRIES_READ: 'industries:read',
  INDUSTRIES_WRITE: 'industries:write',
  INDUSTRIES_DELETE: 'industries:delete', // SUPER_ADMIN ONLY

  TEAM_READ: 'team:read',
  TEAM_WRITE: 'team:write',
  TEAM_DELETE: 'team:delete',           // SUPER_ADMIN ONLY

  BLOGS_READ: 'blogs:read',
  BLOGS_WRITE: 'blogs:write',
  BLOGS_PUBLISH: 'blogs:publish',
  BLOGS_DELETE: 'blogs:delete',         // SUPER_ADMIN ONLY

  MEDIA_READ: 'media:read',
  MEDIA_UPLOAD: 'media:upload',
  MEDIA_MANAGE: 'media:manage',
  MEDIA_DELETE: 'media:delete',         // SUPER_ADMIN ONLY

  HOMEPAGE_READ: 'homepage:read',
  HOMEPAGE_WRITE: 'homepage:write',

  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',     // SUPER_ADMIN & CO_FOUNDER (Brand, Contact, Social, Maintenance, Legal)

  SECURITY_SELF: 'security:self',       // All 3 roles (own password, own profile, own 2FA, own sessions)
  SECURITY_OWN_HISTORY: 'security:own_history', // Own login history & own activity logs
  SECURITY_AUDIT_LOGS: 'security:audit_logs',   // All login history & all activity logs (SUPER_ADMIN & CO_FOUNDER)
  SECURITY_MANAGE_GLOBAL: 'security:manage_global', // SUPER_ADMIN ONLY
  INVITATIONS_MANAGE: 'invitations:manage',         // SUPER_ADMIN ONLY

  USERS_READ_LIMITED: 'users:read_limited',         // Limited directory (TEAM_MEMBER)
  USERS_READ: 'users:read',                         // Full directory (SUPER_ADMIN & CO_FOUNDER)
  USERS_EDIT_TEAM_MEMBER_PROFILE: 'users:edit_team_member_profile', // CO_FOUNDER (basic profile on TEAM_MEMBER only) & SUPER_ADMIN
  USERS_INVITE: 'users:invite',                     // SUPER_ADMIN ONLY
  USERS_CHANGE_ROLE: 'users:change_role',           // SUPER_ADMIN ONLY
  USERS_MANAGE_STATUS: 'users:manage_status',       // SUPER_ADMIN ONLY
  USERS_DELETE: 'users:delete',                     // SUPER_ADMIN ONLY
  USERS_REVOKE_SESSIONS: 'users:revoke_sessions',   // SUPER_ADMIN ONLY

  DB_STATUS: 'db:status',                           // SUPER_ADMIN & CO_FOUNDER
  DB_HEALTH_CHECK: 'db:health_check',               // SUPER_ADMIN & CO_FOUNDER (non-destructive only)
  BACKUPS_EXPORT: 'backups:export',                 // SUPER_ADMIN ONLY
  DB_ADMIN: 'db:admin',                             // SUPER_ADMIN ONLY
})

const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS))

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.SUPER_ADMIN]: ALL_PERMISSIONS,

  [ROLES.CO_FOUNDER]: Object.freeze([
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.INQUIRIES_READ,
    PERMISSIONS.INQUIRIES_MANAGE,
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.PROJECTS_WRITE,
    PERMISSIONS.PROJECTS_PUBLISH,
    PERMISSIONS.PROJECTS_REORDER,
    PERMISSIONS.PROJECTS_FEATURE,
    PERMISSIONS.SERVICES_READ,
    PERMISSIONS.SERVICES_WRITE,
    PERMISSIONS.INDUSTRIES_READ,
    PERMISSIONS.INDUSTRIES_WRITE,
    PERMISSIONS.TEAM_READ,
    PERMISSIONS.TEAM_WRITE,
    PERMISSIONS.BLOGS_READ,
    PERMISSIONS.BLOGS_WRITE,
    PERMISSIONS.BLOGS_PUBLISH,
    PERMISSIONS.MEDIA_READ,
    PERMISSIONS.MEDIA_UPLOAD,
    PERMISSIONS.MEDIA_MANAGE,
    PERMISSIONS.HOMEPAGE_READ,
    PERMISSIONS.HOMEPAGE_WRITE,
    PERMISSIONS.SETTINGS_READ,
    PERMISSIONS.SETTINGS_WRITE,
    PERMISSIONS.SECURITY_SELF,
    PERMISSIONS.SECURITY_OWN_HISTORY,
    PERMISSIONS.SECURITY_AUDIT_LOGS,
    PERMISSIONS.USERS_READ_LIMITED,
    PERMISSIONS.USERS_READ,
    PERMISSIONS.USERS_EDIT_TEAM_MEMBER_PROFILE,
    PERMISSIONS.DB_STATUS,
    PERMISSIONS.DB_HEALTH_CHECK,
  ]),

  [ROLES.TEAM_MEMBER]: Object.freeze([
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.INQUIRIES_READ,
    PERMISSIONS.INQUIRIES_MANAGE,
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.PROJECTS_WRITE,
    PERMISSIONS.PROJECTS_PUBLISH,
    PERMISSIONS.SERVICES_READ,
    PERMISSIONS.SERVICES_WRITE,
    PERMISSIONS.INDUSTRIES_READ,
    PERMISSIONS.INDUSTRIES_WRITE,
    PERMISSIONS.TEAM_READ,
    PERMISSIONS.TEAM_WRITE,
    PERMISSIONS.BLOGS_READ,
    PERMISSIONS.BLOGS_WRITE,
    PERMISSIONS.BLOGS_PUBLISH,
    PERMISSIONS.MEDIA_READ,
    PERMISSIONS.MEDIA_UPLOAD,
    PERMISSIONS.MEDIA_MANAGE,
    PERMISSIONS.HOMEPAGE_READ,
    PERMISSIONS.HOMEPAGE_WRITE,
    PERMISSIONS.SETTINGS_READ,
    PERMISSIONS.SECURITY_SELF,
    PERMISSIONS.SECURITY_OWN_HISTORY,
    PERMISSIONS.USERS_READ_LIMITED,
  ]),
})

export const ROLE_METADATA = Object.freeze({
  [ROLES.SUPER_ADMIN]: {
    role: ROLES.SUPER_ADMIN,
    label: 'Super Admin',
    badge: 'Owner · Full Control',
    summary:
      'Complete agency governance — the sole role authorized for permanent deletions, archiving, invitations, role changes, global security, and database administration.',
    capabilities: [
      'Full access across all content, settings, CRM, and permanent deletions',
      'Invite users, change roles, suspend/delete accounts & revoke sessions',
      'Manage global security/2FA policies, invitations & database backups',
    ],
  },
  [ROLES.CO_FOUNDER]: {
    role: ROLES.CO_FOUNDER,
    label: 'Co-Founder',
    badge: 'Operations & Settings',
    summary:
      'Full operational control over projects, services, homepage, team profiles, blogs, media, CRM, website settings, audit logs, and read-only DB health checks.',
    capabilities: [
      'Manage & publish content, ordering, hero slider & website settings',
      'View login/activity logs, users & edit basic Team Member profiles',
      'Cannot permanently delete/archive records, invite users, or edit Super Admin',
    ],
  },
  [ROLES.TEAM_MEMBER]: {
    role: ROLES.TEAM_MEMBER,
    label: 'Team Member',
    badge: 'Content & Operations',
    summary:
      'Create, edit, and publish authorized website content, upload/edit media, manage permitted inquiries, view settings read-only, and manage own account.',
    capabilities: [
      'Add, edit & publish Projects, Services, Homepage, Team, Blogs & Media',
      'View settings read-only, own login/activity logs & limited directory',
      'Cannot delete/archive records, edit website settings, or manage users',
    ],
  },
})

export function isValidRole(role) {
  return ROLE_LIST.includes(role)
}

export function isValidAccountStatus(status) {
  return ACCOUNT_STATUS_LIST.includes(status)
}

// Strict deny-by-default normalizer: returns null for unknown values.
export function normalizeRoleStrict(role) {
  if (isValidRole(role)) return role
  return null
}

export function getPermissionsForRole(role) {
  if (!isValidRole(role)) return []
  return ROLE_PERMISSIONS[role] || []
}

export function hasPermission(role, permission) {
  if (!isValidRole(role) || !permission) return false
  const perms = ROLE_PERMISSIONS[role]
  return Array.isArray(perms) && perms.includes(permission)
}

export function getRoleLabel(role) {
  return ROLE_METADATA[role]?.label || 'Team Member'
}

export function hasAllPermissions(role, permissions = []) {
  if (!isValidRole(role)) return false
  if (!Array.isArray(permissions) || permissions.length === 0) return false
  return permissions.every((perm) => hasPermission(role, perm))
}

export function hasAnyPermission(role, permissions = []) {
  if (!isValidRole(role)) return false
  if (!Array.isArray(permissions) || permissions.length === 0) return false
  return permissions.some((perm) => hasPermission(role, perm))
}
