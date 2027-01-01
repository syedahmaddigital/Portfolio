import { Router } from 'express'
import {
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
  uploadAdminMedia,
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
import { requireAdminAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAdminAuth)

router.get('/overview', getAdminOverview)

// Inquiries
router.patch('/messages/:id', updateAdminMessageStatus)
router.delete('/messages/:id', deleteAdminMessage)

// Projects Management
router.get('/projects', listAdminProjects)
router.post('/projects', createAdminProject)
router.post('/projects/bulk', bulkUpdateAdminProjects)
router.post('/projects/reorder', reorderAdminProjects)
router.post('/projects/:id/duplicate', duplicateAdminProject)
router.put('/projects/:id', updateAdminProject)
router.patch('/projects/:id', updateAdminProject)
router.delete('/projects/:id', deleteAdminProject)

// Team Members
router.post('/team', createAdminTeamMember)
router.post('/team/reorder', reorderAdminTeamMembers)
router.put('/team/:id', updateAdminTeamMember)
router.patch('/team/:id', updateAdminTeamMember)
router.delete('/team/:id', deleteAdminTeamMember)

// Blogs
router.post('/blogs', createAdminBlog)
router.put('/blogs/:id', updateAdminBlog)
router.delete('/blogs/:id', deleteAdminBlog)

// Cloudinary Upload
router.post('/upload', uploadAdminMedia)

export default router
