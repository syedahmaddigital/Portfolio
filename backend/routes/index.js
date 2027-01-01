import { Router } from 'express'
import { notFoundApiHandler } from '../middleware/errorHandler.js'
import adminRoutes from './adminRoutes.js'
import authRoutes from './authRoutes.js'
import contactRoutes from './contactRoutes.js'
import healthRoutes from './healthRoutes.js'
import projectRoutes from './projectRoutes.js'
import teamRoutes from './teamRoutes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/admin', adminRoutes)
router.use('/contact', contactRoutes)
router.use('/projects', projectRoutes)
router.use('/team', teamRoutes)
router.use(notFoundApiHandler)

export default router
