// Centralized Role-Based Access Control (RBAC) configuration.
// Mirrored identically in frontend/src/config/rbac.js.
// Deny-by-default: any unknown or missing role receives zero permissions.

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
  INQUIRIES_DELETE: 'inquiries:delete',

  PROJECTS_READ: 'projects:read',
  PROJECTS_WRITE: 'projects:write',
  PROJECTS_PUBLISH: 'projects:publish',
  PROJECTS_DELETE: 'projects:delete',

  SERVICES_READ: 'services:read',
  SERVICES_WRITE: 'services:write',
  SERVICES_DELETE: 'services:delete',

  TEAM_READ: 'team:read',
  TEAM_WRITE: 'team:write',
  TEAM_DELETE: 'team:delete',

  BLOGS_READ: 'blogs:read',
  BLOGS_WRITE: 'blogs:write',
  BLOGS_PUBLISH: 'blogs:publish',
  BLOGS_DELETE: 'blogs:delete',

  MEDIA_READ: 'media:read',
  MEDIA_UPLOAD: 'media:upload',
  MEDIA_MANAGE: 'media:manage',
  MEDIA_DELETE: 'media:delete',

  HOMEPAGE_READ: 'homepage:read',
  HOMEPAGE_WRITE: 'homepage:write',

  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',

  SECURITY_SELF: 'security:self',
  SECURITY_AUDIT_LOGS: 'security:audit_logs',
  SECURITY_MANAGE_GLOBAL: 'security:manage_global',
  INVITATIONS_MANAGE: 'invitations:manage',

  USERS_READ: 'users:read',
  USERS_INVITE: 'users:invite',
  USERS_CHANGE_ROLE: 'users:change_role',
  USERS_MANAGE_STATUS: 'users:manage_status',
  USERS_DELETE: 'users:delete',
  USERS_REVOKE_SESSIONS: 'users:revoke_sessions',

  BACKUPS_EXPORT: 'backups:export',
})

const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS))

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.SUPER_ADMIN]: ALL_PERMISSIONS,

  [ROLES.CO_FOUNDER]: Object.freeze([
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.INQUIRIES_READ,
    PERMISSIONS.INQUIRIES_MANAGE,
    PERMISSIONS.INQUIRIES_DELETE,
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.PROJECTS_WRITE,
    PERMISSIONS.PROJECTS_PUBLISH,
    PERMISSIONS.PROJECTS_DELETE,
    PERMISSIONS.SERVICES_READ,
    PERMISSIONS.SERVICES_WRITE,
    PERMISSIONS.SERVICES_DELETE,
    PERMISSIONS.TEAM_READ,
    PERMISSIONS.TEAM_WRITE,
    PERMISSIONS.TEAM_DELETE,
    PERMISSIONS.BLOGS_READ,
    PERMISSIONS.BLOGS_WRITE,
    PERMISSIONS.BLOGS_PUBLISH,
    PERMISSIONS.BLOGS_DELETE,
    PERMISSIONS.MEDIA_READ,
    PERMISSIONS.MEDIA_UPLOAD,
    PERMISSIONS.MEDIA_MANAGE,
    PERMISSIONS.MEDIA_DELETE,
    PERMISSIONS.HOMEPAGE_READ,
    PERMISSIONS.HOMEPAGE_WRITE,
    PERMISSIONS.SETTINGS_READ,
    PERMISSIONS.SECURITY_SELF,
    PERMISSIONS.SECURITY_AUDIT_LOGS,
    PERMISSIONS.USERS_READ,
  ]),

  [ROLES.TEAM_MEMBER]: Object.freeze([
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.INQUIRIES_READ,
    PERMISSIONS.PROJECTS_READ,
    PERMISSIONS.PROJECTS_WRITE,
    PERMISSIONS.SERVICES_READ,
    PERMISSIONS.TEAM_READ,
    PERMISSIONS.BLOGS_READ,
    PERMISSIONS.BLOGS_WRITE,
    PERMISSIONS.MEDIA_READ,
    PERMISSIONS.MEDIA_UPLOAD,
    PERMISSIONS.HOMEPAGE_READ,
    PERMISSIONS.SECURITY_SELF,
  ]),
})

export const ROLE_METADATA = Object.freeze({
  [ROLES.SUPER_ADMIN]: {
    role: ROLES.SUPER_ADMIN,
    label: 'Super Admin',
    badge: 'Owner · Full Control',
    summary:
      'Complete agency authority including user invitations, role changes, account status, session revocation, global security, and database backups.',
    capabilities: [
      'Full access to Projects, Services, Team, Blogs, CRM & Settings',
      'Invite users, assign roles, suspend/delete accounts & revoke sessions',
      'Manage global security, invitation policies & database backups',
    ],
  },
  [ROLES.CO_FOUNDER]: {
    role: ROLES.CO_FOUNDER,
    label: 'Co-Founder',
    badge: 'Operations & Publishing',
    summary:
      'Manage day-to-day agency content, client inquiries, publishing, services, team profiles, and view audit logs without Super Admin governance access.',
    capabilities: [
      'Create, edit, publish & manage Projects, Services, Team & Blogs',
      'Manage Client Inquiries CRM, Homepage & Media Library',
      'Cannot invite/delete users, change roles, or touch Super Admin',
    ],
  },
  [ROLES.TEAM_MEMBER]: {
    role: ROLES.TEAM_MEMBER,
    label: 'Team Member',
    badge: 'Contributor',
    summary:
      'Draft projects and blog articles, upload media assets, and view workspace dashboards without publishing, deleting, or changing global settings.',
    capabilities: [
      'Draft Projects & Blog posts and upload Media assets',
      'View Dashboard overview, Services, Team profiles & Inquiries',
      'Cannot publish, delete, edit settings, or manage other users',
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
