import cors from 'cors'
import express from 'express'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import apiRoutes from './routes/index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()

app.set('trust proxy', 1)

app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin requests and configured live domains
      if (!origin || env.allowedOrigins.includes('*') || env.allowedOrigins.includes(origin)) {
        return cb(null, true)
      }
      return cb(new Error('Origin not allowed by CORS'))
    },
  }),
)

app.use(express.json({ limit: '20kb' }))

// MVC API routes
app.use('/api', apiRoutes)

// Serve built production frontend on the same live domain when frontend/dist exists
const distDir = join(__dirname, '..', 'frontend', 'dist')
if (existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '7d', index: false }))
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(join(distDir, 'index.html'))
  })
}

app.use(errorHandler)

export default app
