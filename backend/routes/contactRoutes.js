import { Router } from 'express'
import { createContactInquiry } from '../controllers/contactController.js'
import { createRateLimiter } from '../middleware/rateLimit.js'

const router = Router()

const contactRateLimiter = createRateLimiter({
  windowMs: 3600_000,
  maxRequests: 5,
  message: 'Too many messages. Try again later.',
})

router.post('/', contactRateLimiter, createContactInquiry)

export default router
