const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')
const FORMSPREE_URL = (import.meta.env.VITE_FORMSPREE_URL ?? '').trim()
export const MEETING_BOOKING_URL = (import.meta.env.VITE_BOOKING_URL ?? '').trim()

export const hasRemoteContactApi = Boolean(FORMSPREE_URL || API)

async function parseJsonResponse(res, fallbackError) {
  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {}
  if (!res.ok) {
    throw new Error(data.error || fallbackError)
  }
  return data
}

/* Fetches projects from the live API when configured; falls back cleanly to bundled live projects. */
export async function fetchProjects(fallback) {
  if (!API) return fallback
  try {
    const res = await fetch(`${API}/api/projects`, { headers: { Accept: 'application/json' } })
    if (!res.ok) return fallback
    const data = await res.json()
    return Array.isArray(data) && data.length ? data : fallback
  } catch {
    return fallback
  }
}

/* Production contact submission: supports live Express/Mongo API or external Formspree endpoint. */
export async function sendMessage(payload) {
  const endpoint = FORMSPREE_URL || `${API}/api/contact`
  let res
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error('Unable to send right now. Please reach out directly via WhatsApp or email below.')
  }

  return parseJsonResponse(
    res,
    'Could not submit your inquiry right now. Please message us on WhatsApp or email directly.',
  )
}

/* Admin authentication & protected dashboard endpoints */
export async function loginAdmin({ email, password }) {
  let res
  try {
    res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })
  } catch {
    throw new Error('Cannot reach the backend server. Make sure the backend API is running.')
  }
  return parseJsonResponse(res, 'Sign in failed. Please check your email and password.')
}

export async function fetchAdminProfile(token) {
  const res = await fetch(`${API}/api/auth/me`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  return parseJsonResponse(res, 'Session expired. Please sign in again.')
}

export async function fetchAdminOverview(token) {
  const res = await fetch(`${API}/api/admin/overview`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  return parseJsonResponse(res, 'Could not load admin inquiries.')
}

export async function deleteAdminInquiry(token, id) {
  const res = await fetch(`${API}/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  return parseJsonResponse(res, 'Could not delete inquiry.')
}
