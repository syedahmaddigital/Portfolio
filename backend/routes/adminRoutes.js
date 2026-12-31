import { Router } from 'express'
import {
  createAdminBlog,
  createAdminProject,
  createAdminTeamMember,
  deleteAdminBlog,
  deleteAdminMessage,
  deleteAdminProject,
  deleteAdminTeamMember,
  getAdminOverview,
  updateAdminBlog,
  updateAdminMessageStatus,
  updateAdminProject,
  updateAdminTeamMember,
  uploadAdminMedia,
} from '../controllers/adminController.js'
import { requireAdminAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAdminAuth)

router.get('/overview', getAdminOverview)

// Inquiries
router.patch('/messages/:id', updateAdminMessageStatus)
router.delete('/messages/:id', deleteAdminMessage)

// Projects
router.post('/projects', createAdminProject)
router.put('/projects/:id', updateAdminProject)
router.delete('/projects/:id', deleteAdminProject)

// Team Members
router.post('/team', createAdminTeamMember)
router.put('/team/:id', updateAdminTeamMember)
router.delete('/team/:id', deleteAdminTeamMember)

// Blogs
router.post('/blogs', createAdminBlog)
router.put('/blogs/:id', updateAdminBlog)
router.delete('/blogs/:id', deleteAdminBlog)

// Cloudinary Upload
router.post('/upload', uploadAdminMedia)

export default router
