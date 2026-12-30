import app from '../app.js'
import { connectDatabase } from '../config/db.js'

// Vercel Serverless Function entry point
export default async function handler(req, res) {
  await connectDatabase()
  return app(req, res)
}
