import { Router } from 'express'
import { deleteAdminMessage, getAdminOverview } from '../controllers/adminController.js'
import { requireAdminAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAdminAuth)
router.get('/overview', getAdminOverview)
router.delete('/messages/:id', deleteAdminMessage)

export default router
