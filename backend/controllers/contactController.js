import { appendFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDbConnected } from '../config/db.js'
import Message from '../models/Message.js'
import { recordActivity } from '../utils/activity.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FALLBACK_FILE = process.env.VERCEL
  ? '/tmp/messages.jsonl'
  : join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'messages.jsonl')

function buildInquiryPayload(body, ip) {
  const {
    name = '',
    businessName = '',
    company = '',
    email = '',
    phone = '',
    location = '',
    businessType = '',
    industry = '',
    project = '',
    service = '',
    budget = '',
    message = '',
  } = body

  const resolvedCompany = String(company || businessName).trim().slice(0, 100)
  const resolvedIndustry = String(industry || businessType).trim().slice(0, 80)

  return {
    name: String(name).trim().slice(0, 80),
    businessName: resolvedCompany,
    company: resolvedCompany,
    email: String(email).trim().toLowerCase().slice(0, 120),
    phone: String(phone).trim().slice(0, 40),
    location: String(location).trim().slice(0, 80),
    businessType: resolvedIndustry.slice(0, 60),
    industry: resolvedIndustry,
    project: String(project).trim().slice(0, 100),
    service: String(service).trim().slice(0, 80),
    budget: String(budget).trim().slice(0, 40),
    message: String(message).trim().slice(0, 2000),
    ip,
  }
}

export async function createContactInquiry(req, res, next) {
  try {
    const body = req.body ?? {}

    // Honeypot: automated bots fill this hidden field; humans never see it
    if (body.website) {
      return res.json({ ok: true })
    }

    const doc = buildInquiryPayload(body, req.ip)

    if (!doc.name || !EMAIL_RE.test(doc.email) || doc.message.length < 5) {
      return res.status(400).json({
        ok: false,
        error: 'Please fill your name, a valid email and project details.',
      })
    }

    if (isDbConnected()) {
      await Message.create(doc)
      await recordActivity({
        action: 'New client inquiry received',
        detail: `${doc.name}${doc.service ? ` · ${doc.service}` : ''}`,
        category: 'inquiry',
        actor: doc.name,
      })
      return res.status(201).json({ ok: true, stored: 'mongodb' })
    }

    // Fallback when MongoDB is offline: persist inquiry to backend/data/messages.jsonl
    await mkdir(dirname(FALLBACK_FILE), { recursive: true })
    await appendFile(
      FALLBACK_FILE,
      JSON.stringify({ ...doc, at: new Date().toISOString() }) + '\n',
    )
    return res.status(201).json({ ok: true, stored: 'file' })
  } catch (err) {
    return next(err)
  }
}
