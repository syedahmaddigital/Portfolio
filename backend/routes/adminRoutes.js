import { Router } from 'express'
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
  deleteAdminUser,
  disableAdmin2FA,
  downloadDatabaseBackup,
  enableAdmin2FA,
  getSecurityOverview,
  logoutAllDevices,
  setupAdmin2FA,
  updateAdminUser,
} from '../controllers/securityController.js'
import {
  getAdminSiteConfig,
  updateAdminSiteConfig,
} from '../controllers/siteConfigController.js'
import { requireAdminAuth, requireRole } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAdminAuth)

const canWriteContent = requireRole(['super_admin', 'editor'])
const superAdminOnly = requireRole(['super_admin'])

router.get('/overview', getAdminOverview)

// Homepage Management & Website Settings
router.get('/site-config', getAdminSiteConfig)
router.put('/site-config', canWriteContent, updateAdminSiteConfig)

// Inquiries (CRM)
router.delete('/messages/spam/clear', canWriteContent, clearSpamMessages)
router.patch('/messages/:id', canWriteContent, updateAdminMessageStatus)
router.delete('/messages/:id', canWriteContent, deleteAdminMessage)

// Projects Management
router.get('/projects', listAdminProjects)
router.post('/projects', canWriteContent, createAdminProject)
router.post('/projects/bulk', canWriteContent, bulkUpdateAdminProjects)
router.post('/projects/reorder', canWriteContent, reorderAdminProjects)
router.post('/projects/:id/duplicate', canWriteContent, duplicateAdminProject)
router.put('/projects/:id', canWriteContent, updateAdminProject)
router.patch('/projects/:id', canWriteContent, updateAdminProject)
router.delete('/projects/:id', canWriteContent, deleteAdminProject)

// Services & Categories Management
router.get('/services', listAdminServices)
router.post('/services', canWriteContent, createAdminService)
router.post('/services/reorder', canWriteContent, reorderAdminServices)
router.put('/services/:id', canWriteContent, updateAdminService)
router.patch('/services/:id', canWriteContent, updateAdminService)
router.delete('/services/:id', canWriteContent, deleteAdminService)

router.post('/service-categories', canWriteContent, createAdminServiceCategory)
router.post('/service-categories/reorder', canWriteContent, reorderAdminServiceCategories)
router.put('/service-categories/:id', canWriteContent, updateAdminServiceCategory)
router.patch('/service-categories/:id', canWriteContent, updateAdminServiceCategory)
router.delete('/service-categories/:id', canWriteContent, deleteAdminServiceCategory)

// Team Members
router.post('/team', canWriteContent, createAdminTeamMember)
router.post('/team/reorder', canWriteContent, reorderAdminTeamMembers)
router.put('/team/:id', canWriteContent, updateAdminTeamMember)
router.patch('/team/:id', canWriteContent, updateAdminTeamMember)
router.delete('/team/:id', canWriteContent, deleteAdminTeamMember)

// Blogs & SEO
router.post('/blogs', canWriteContent, createAdminBlog)
router.put('/blogs/:id', canWriteContent, updateAdminBlog)
router.delete('/blogs/:id', canWriteContent, deleteAdminBlog)

// Media Library (tracked in DB + WebP optimization + usage tracking)
router.get('/media', listAdminMedia)
router.post('/media', canWriteContent, uploadMediaAsset)
router.patch('/media/:id', canWriteContent, updateMediaAsset)
router.post('/media/:id/replace', canWriteContent, replaceMediaAsset)
router.delete('/media/:id', canWriteContent, deleteMediaAsset)
router.post('/upload', canWriteContent, uploadMediaAsset)

// Security, 2FA, RBAC, Login History & Backups
router.get('/security/overview', getSecurityOverview)
router.post('/security/2fa/setup', setupAdmin2FA)
router.post('/security/2fa/enable', enableAdmin2FA)
router.post('/security/2fa/disable', disableAdmin2FA)
router.post('/security/logout-all', logoutAllDevices)
router.get('/security/backup', superAdminOnly, downloadDatabaseBackup)
router.post('/security/users', superAdminOnly, createAdminUser)
router.patch('/security/users/:id', superAdminOnly, updateAdminUser)
router.delete('/security/users/:id', superAdminOnly, deleteAdminUser)

export default router
