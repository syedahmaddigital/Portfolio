import { Router } from 'express'
import { getPublicBlogBySlug, getPublicBlogs } from '../controllers/blogController.js'

const router = Router()

router.get('/', getPublicBlogs)
router.get('/:slug', getPublicBlogBySlug)

export default router

