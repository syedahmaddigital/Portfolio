import { Router } from 'express'
import { getPublicSiteConfig } from '../controllers/siteConfigController.js'
import { notFoundApiHandler } from '../middleware/errorHandler.js'
import adminRoutes from './adminRoutes.js'
import authRoutes from './authRoutes.js'
import blogRoutes from './blogRoutes.js'
import contactRoutes from './contactRoutes.js'
import healthRoutes from './healthRoutes.js'
import projectRoutes from './projectRoutes.js'
import serviceRoutes from './serviceRoutes.js'
import teamRoutes from './teamRoutes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/admin', adminRoutes)
router.use('/contact', contactRoutes)
router.use('/projects', projectRoutes)
router.use('/services', serviceRoutes)
router.use('/team', teamRoutes)
router.use('/blogs', blogRoutes)
router.get('/site-config', getPublicSiteConfig)
router.use(notFoundApiHandler)

export default router
