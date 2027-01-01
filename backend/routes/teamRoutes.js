import { Router } from 'express'
import { getPublishedTeam } from '../controllers/teamController.js'

const router = Router()

router.get('/', getPublishedTeam)

export default router
