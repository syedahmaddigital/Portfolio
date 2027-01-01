import { Router } from 'express'
import { getPublicServiceBySlug, getPublicServices } from '../controllers/serviceController.js'

const router = Router()

router.get('/', getPublicServices)
router.get('/:slug', getPublicServiceBySlug)

export default router
