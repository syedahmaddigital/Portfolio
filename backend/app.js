import cors from 'cors'
import express from 'express'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from './config/env.js'
import { getDynamicSitemap } from './controllers/blogController.js'
import { errorHandler } from './middleware/errorHandler.js'
import apiRoutes from './routes/index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()

app.set('trust proxy', 1)

app.use(
  cors((req, cb) => {
    const origin = req.headers.origin
    const host = req.headers.host
    const isSameHost =
      origin &&
      host &&
      (origin === `http://${host}` || origin === `https://${host}`)
    const isLocalDev =
      env.nodeEnv !== 'production' &&
      origin &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

    if (
      !origin ||
      isSameHost ||
      isLocalDev ||
      env.allowedOrigins.includes('*') ||
      env.allowedOrigins.includes(origin)
    ) {
      return cb(null, { origin: true })
    }
    return cb(new Error('Origin not allowed by CORS'))
  }),
)

// Apply larger JSON body parsers for authenticated uploads & rich content; keep strict default elsewhere
app.use('/api/admin/upload', express.json({ limit: '10mb' }))
app.use('/api/admin/media', express.json({ limit: '10mb' }))
app.use('/api/admin/blogs', express.json({ limit: '1mb' }))
app.use('/api/admin/site-config', express.json({ limit: '1mb' }))
app.use(express.json({ limit: '50kb' }))

// Dynamic XML sitemap reflecting all live published blogs, projects, and services
app.get('/sitemap.xml', getDynamicSitemap)

// MVC API routes
app.use('/api/admin', (_req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
  next()
})
app.use('/api/auth', (_req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
  next()
})
app.use('/api', apiRoutes)

// Serve built production frontend on the same live domain when frontend/dist exists;
// otherwise expose a clean root status payload for standalone backend deployments (e.g. Vercel).
const distDir = join(__dirname, '..', 'frontend', 'dist')
if (existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '7d', index: false }))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(join(distDir, 'index.html'))
  })
} else {
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'Syed Ahmad Digital API',
      health: '/api/health',
    })
  })
}

app.use(errorHandler)

export default app
