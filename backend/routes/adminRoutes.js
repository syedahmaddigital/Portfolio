import { Router } from 'express'
import { PERMISSIONS } from '../config/rbac.js'
import {
  clearSpamMessages,
  createAdminBlog,
  createAdminTeamMember,
  deleteAdminBlog,
  deleteAdminMessage,
  deleteAdminTeamMember,
  getAdminOverview,
  reorderAdminTeamMembers,
  updateAdminBlog,
  updateAdminMessageStatus,
  updateAdminTeamMember,
} from '../controllers/adminController.js'
import {
  bulkUpdateAdminProjects,
  createAdminProject,
  deleteAdminProject,
  duplicateAdminProject,
  listAdminProjects,
  reorderAdminProjects,
  updateAdminProject,
} from '../controllers/adminProjectController.js'
import {
  createAdminService,
  createAdminServiceCategory,
  deleteAdminService,
  deleteAdminServiceCategory,
  listAdminServices,
  reorderAdminServiceCategories,
  reorderAdminServices,
  updateAdminService,
  updateAdminServiceCategory,
} from '../controllers/adminServiceController.js'
import {
  deleteMediaAsset,
  listAdminMedia,
  replaceMediaAsset,
  updateMediaAsset,
  uploadMediaAsset,
} from '../controllers/mediaController.js'
import {
  createAdminUser,
  createInvitation,
  deleteAdminUser,
  disableAdmin2FA,
  downloadDatabaseBackup,
  enableAdmin2FA,
  getSecurityOverview,
  logoutAllDevices,
  resendInvitation,
  revokeAdminUserSessions,
  revokeInvitation,
  runDatabaseHealthCheck,
  sendUserPasswordResetLink,
  setupAdmin2FA,
  updateAdminUser,
  updateGlobalSecuritySettings,
  updateTeamMemberBasicProfile,
} from '../controllers/securityController.js'
import {
  getAdminSiteConfig,
  updateAdminSiteConfig,
} from '../controllers/siteConfigController.js'
import {
  protectSuperAdminTarget,
  requireAdminAuth,
  requireAnyPermission,
  requirePermission,
  requireSuperAdmin,
} from '../middleware/authMiddleware.js'
import { createRateLimiter } from '../middleware/rateLimit.js'

const router = Router()

const invitationRateLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 25,
  message: 'Too many invitation requests. Please wait a few minutes and try again.',
})

// Every admin route requires a live MongoDB-verified Active user with a valid role
router.use(requireAdminAuth)

router.get('/overview', requirePermission(PERMISSIONS.DASHBOARD_VIEW), getAdminOverview)

// Homepage Management & Website Settings (fine-grained check also enforced inside controller)
router.get(
  '/site-config',
  requireAnyPermission(PERMISSIONS.HOMEPAGE_READ, PERMISSIONS.SETTINGS_READ),
  getAdminSiteConfig,
)
router.put(
  '/site-config',
  requireAnyPermission(PERMISSIONS.HOMEPAGE_WRITE, PERMISSIONS.SETTINGS_WRITE),
  updateAdminSiteConfig,
)

// Client Inquiries (CRM)
router.delete(
  '/messages/spam/clear',
  requirePermission(PERMISSIONS.INQUIRIES_DELETE),
  clearSpamMessages,
)
router.patch(
  '/messages/:id',
  requirePermission(PERMISSIONS.INQUIRIES_MANAGE),
  updateAdminMessageStatus,
)
router.delete(
  '/messages/:id',
  requirePermission(PERMISSIONS.INQUIRIES_DELETE),
  deleteAdminMessage,
)

// Projects Management
router.get('/projects', requirePermission(PERMISSIONS.PROJECTS_READ), listAdminProjects)
router.post('/projects', requirePermission(PERMISSIONS.PROJECTS_WRITE), createAdminProject)
router.post(
  '/projects/bulk',
  requirePermission(PERMISSIONS.PROJECTS_PUBLISH),
  bulkUpdateAdminProjects,
)
router.post(
  '/projects/reorder',
  requirePermission(PERMISSIONS.PROJECTS_REORDER),
  reorderAdminProjects,
)
router.post(
  '/projects/:id/duplicate',
  requirePermission(PERMISSIONS.PROJECTS_WRITE),
  duplicateAdminProject,
)
router.put('/projects/:id', requirePermission(PERMISSIONS.PROJECTS_WRITE), updateAdminProject)
router.patch('/projects/:id', requirePermission(PERMISSIONS.PROJECTS_WRITE), updateAdminProject)
router.delete('/projects/:id', requirePermission(PERMISSIONS.PROJECTS_DELETE), deleteAdminProject)

// Services & Categories Management
router.get('/services', requirePermission(PERMISSIONS.SERVICES_READ), listAdminServices)
router.post('/services', requirePermission(PERMISSIONS.SERVICES_WRITE), createAdminService)
router.post(
  '/services/reorder',
  requirePermission(PERMISSIONS.SERVICES_WRITE),
  reorderAdminServices,
)
router.put('/services/:id', requirePermission(PERMISSIONS.SERVICES_WRITE), updateAdminService)
router.patch('/services/:id', requirePermission(PERMISSIONS.SERVICES_WRITE), updateAdminService)
router.delete('/services/:id', requirePermission(PERMISSIONS.SERVICES_DELETE), deleteAdminService)

router.post(
  '/service-categories',
  requirePermission(PERMISSIONS.SERVICES_WRITE),
  createAdminServiceCategory,
)
router.post(
  '/service-categories/reorder',
  requirePermission(PERMISSIONS.SERVICES_WRITE),
  reorderAdminServiceCategories,
)
router.put(
  '/service-categories/:id',
  requirePermission(PERMISSIONS.SERVICES_WRITE),
  updateAdminServiceCategory,
)
router.patch(
  '/service-categories/:id',
  requirePermission(PERMISSIONS.SERVICES_WRITE),
  updateAdminServiceCategory,
)
router.delete(
  '/service-categories/:id',
  requirePermission(PERMISSIONS.SERVICES_DELETE),
  deleteAdminServiceCategory,
)

// Team Profiles Management (Public Agency Team — separate from Dashboard RBAC roles)
router.post('/team', requirePermission(PERMISSIONS.TEAM_WRITE), createAdminTeamMember)
router.post('/team/reorder', requirePermission(PERMISSIONS.TEAM_WRITE), reorderAdminTeamMembers)
router.put('/team/:id', requirePermission(PERMISSIONS.TEAM_WRITE), updateAdminTeamMember)
router.patch('/team/:id', requirePermission(PERMISSIONS.TEAM_WRITE), updateAdminTeamMember)
router.delete('/team/:id', requirePermission(PERMISSIONS.TEAM_DELETE), deleteAdminTeamMember)

// Blogs & SEO
router.post('/blogs', requirePermission(PERMISSIONS.BLOGS_WRITE), createAdminBlog)
router.put('/blogs/:id', requirePermission(PERMISSIONS.BLOGS_WRITE), updateAdminBlog)
router.delete('/blogs/:id', requirePermission(PERMISSIONS.BLOGS_DELETE), deleteAdminBlog)

// Media Library
router.get('/media', requirePermission(PERMISSIONS.MEDIA_READ), listAdminMedia)
router.post('/media', requirePermission(PERMISSIONS.MEDIA_UPLOAD), uploadMediaAsset)
router.patch('/media/:id', requirePermission(PERMISSIONS.MEDIA_MANAGE), updateMediaAsset)
router.post('/media/:id/replace', requirePermission(PERMISSIONS.MEDIA_MANAGE), replaceMediaAsset)
router.delete('/media/:id', requirePermission(PERMISSIONS.MEDIA_DELETE), deleteMediaAsset)
router.post('/upload', requirePermission(PERMISSIONS.MEDIA_UPLOAD), uploadMediaAsset)

// Security, 2FA, RBAC Users, Global Security Settings & Database Backups
router.get('/security/overview', requirePermission(PERMISSIONS.SECURITY_SELF), getSecurityOverview)
router.post('/security/2fa/setup', requirePermission(PERMISSIONS.SECURITY_SELF), setupAdmin2FA)
router.post('/security/2fa/enable', requirePermission(PERMISSIONS.SECURITY_SELF), enableAdmin2FA)
router.post('/security/2fa/disable', requirePermission(PERMISSIONS.SECURITY_SELF), disableAdmin2FA)
router.post('/security/logout-all', requirePermission(PERMISSIONS.SECURITY_SELF), logoutAllDevices)

// Approved non-destructive DB health check (SUPER_ADMIN & CO_FOUNDER)
router.get(
  '/security/db-health',
  requirePermission(PERMISSIONS.DB_HEALTH_CHECK),
  runDatabaseHealthCheck,
)

// Basic Team Member profile editing (CO_FOUNDER & SUPER_ADMIN; strictly TEAM_MEMBER targets only)
router.patch(
  '/security/users/:id/profile',
  requirePermission(PERMISSIONS.USERS_EDIT_TEAM_MEMBER_PROFILE),
  protectSuperAdminTarget,
  updateTeamMemberBasicProfile,
)

// SUPER_ADMIN ONLY governance endpoints
router.put(
  '/security/settings',
  requireSuperAdmin,
  requirePermission(PERMISSIONS.SECURITY_MANAGE_GLOBAL, PERMISSIONS.INVITATIONS_MANAGE),
  updateGlobalSecuritySettings,
)
router.get(
  '/security/backup',
  requireSuperAdmin,
  requirePermission(PERMISSIONS.BACKUPS_EXPORT),
  downloadDatabaseBackup,
)
router.post(
  '/security/users',
  requireSuperAdmin,
  requirePermission(PERMISSIONS.USERS_INVITE),
  createAdminUser,
)
router.post(
  '/security/invitations',
  invitationRateLimiter,
  requireSuperAdmin,
  requirePermission(PERMISSIONS.USERS_INVITE, PERMISSIONS.INVITATIONS_MANAGE),
  createInvitation,
)
router.post(
  '/security/invitations/:id/resend',
  invitationRateLimiter,
  requireSuperAdmin,
  requirePermission(PERMISSIONS.INVITATIONS_MANAGE),
  resendInvitation,
)
router.post(
  '/security/invitations/:id/revoke',
  requireSuperAdmin,
  requirePermission(PERMISSIONS.INVITATIONS_MANAGE),
  revokeInvitation,
)
router.patch(
  '/security/users/:id',
  requireSuperAdmin,
  requireAnyPermission(PERMISSIONS.USERS_CHANGE_ROLE, PERMISSIONS.USERS_MANAGE_STATUS),
  protectSuperAdminTarget,
  updateAdminUser,
)
router.post(
  '/security/users/:id/send-reset',
  requireSuperAdmin,
  requirePermission(PERMISSIONS.USERS_MANAGE_STATUS),
  protectSuperAdminTarget,
  sendUserPasswordResetLink,
)
router.post(
  '/security/users/:id/revoke-sessions',
  requireSuperAdmin,
  requirePermission(PERMISSIONS.USERS_REVOKE_SESSIONS),
  protectSuperAdminTarget,
  revokeAdminUserSessions,
)
router.delete(
  '/security/users/:id',
  requireSuperAdmin,
  requirePermission(PERMISSIONS.USERS_DELETE),
  protectSuperAdminTarget,
  deleteAdminUser,
)

export default router
