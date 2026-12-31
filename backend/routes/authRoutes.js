import { Router } from 'express'
import {
  getAdminProfile,
  loginAdmin,
  updateAdminPassword,
} from '../controllers/authController.js'
import { requireAdminAuth } from '../middleware/authMiddleware.js'
import { createRateLimiter } from '../middleware/rateLimit.js'

const router = Router()

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 10,
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
})

router.post('/login', loginRateLimiter, loginAdmin)
router.get('/me', requireAdminAuth, getAdminProfile)
router.patch('/password', requireAdminAuth, updateAdminPassword)

export default router
