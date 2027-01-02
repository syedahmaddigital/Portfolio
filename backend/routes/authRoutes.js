import { Router } from 'express'
import {
  acceptInvitation,
  completePasswordReset,
  getAdminProfile,
  getInvitationDetails,
  loginAdmin,
  requestPasswordReset,
  updateAdminPassword,
  updateOwnProfile,
  verifyAdmin2FA,
} from '../controllers/authController.js'
import { requireAdminAuth } from '../middleware/authMiddleware.js'
import { createRateLimiter } from '../middleware/rateLimit.js'

const router = Router()

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 15,
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
})

router.post('/login', loginRateLimiter, loginAdmin)
router.post('/login/2fa', loginRateLimiter, verifyAdmin2FA)
router.post('/forgot-password', loginRateLimiter, requestPasswordReset)
router.post('/reset-password', loginRateLimiter, completePasswordReset)
router.get('/invitations/:token', loginRateLimiter, getInvitationDetails)
router.post('/invitations/accept', loginRateLimiter, acceptInvitation)
router.get('/me', requireAdminAuth, getAdminProfile)
router.patch('/profile', requireAdminAuth, updateOwnProfile)
router.patch('/password', requireAdminAuth, updateAdminPassword)

export default router
