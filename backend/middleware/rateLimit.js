// Lightweight per-IP sliding-window rate limiter middleware
export function createRateLimiter({
  windowMs = 3600_000,
  maxRequests = 5,
  message = 'Too many requests. Try again later.',
} = {}) {
  const hits = new Map()

  return function rateLimiter(req, res, next) {
    // Allow honeypot submissions to pass straight to controller without consuming quota
    if (req.body && req.body.website) {
      return next()
    }

    const now = Date.now()
    const key = req.ip || 'unknown'
    const recent = (hits.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs)

    if (recent.length >= maxRequests) {
      hits.set(key, recent)
      return res.status(429).json({ ok: false, error: message })
    }

    recent.push(now)
    hits.set(key, recent)
    return next()
  }
}
