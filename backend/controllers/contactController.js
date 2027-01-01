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

const SPAM_KEYWORDS_RE =
  /\b(crypto\s*signal|forex\s*bot|casino\s*bonus|buy\s*backlinks|adult\s*dating|viagra|cialis|porn|escort\s*service|whatsapp\s*blast\s*software)\b/i

function detectPotentialSpam(doc) {
  const combined = `${doc.name} ${doc.email} ${doc.message}`
  const linkMatches = combined.match(/https?:\/\/|www\./gi) || []
  if (linkMatches.length >= 3) {
    return { isSpam: true, reason: 'Multiple promotional URLs detected' }
  }
  if (SPAM_KEYWORDS_RE.test(combined)) {
    return { isSpam: true, reason: 'Flagged spam keywords detected' }
  }
  return { isSpam: false, reason: '' }
}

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

    const spamCheck = detectPotentialSpam(doc)
    const record = {
      ...doc,
      status: spamCheck.isSpam ? 'spam' : 'new',
      isSpam: spamCheck.isSpam,
      spamReason: spamCheck.reason,
    }

    if (isDbConnected()) {
      await Message.create(record)
      await recordActivity({
        action: spamCheck.isSpam ? 'Potential spam inquiry filtered' : 'New client inquiry received',
        detail: `${doc.name}${doc.service ? ` · ${doc.service}` : ''}`,
        category: 'inquiry',
        actor: doc.name,
      })
      return res.status(201).json({ ok: true, stored: 'database' })
    }

    // Fallback when database is offline
    await mkdir(dirname(FALLBACK_FILE), { recursive: true })
    await appendFile(
      FALLBACK_FILE,
      JSON.stringify({ ...record, at: new Date().toISOString() }) + '\n',
    )
    return res.status(201).json({ ok: true, stored: 'file' })
  } catch (err) {
    return next(err)
  }
}
