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

function authHeaders(token, json = false) {
  return {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  }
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
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Session expired. Please sign in again.')
}

export async function updateAdminPassword(token, payload) {
  const res = await fetch(`${API}/api/auth/password`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not update password.')
}

export async function fetchAdminOverview(token) {
  const res = await fetch(`${API}/api/admin/overview`, {
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Could not load admin dashboard data.')
}

export async function updateAdminInquiryStatus(token, id, status) {
  const res = await fetch(`${API}/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify({ status }),
  })
  return parseJsonResponse(res, 'Could not update inquiry status.')
}

export async function deleteAdminInquiry(token, id) {
  const res = await fetch(`${API}/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Could not delete inquiry.')
}

export async function createAdminProject(token, payload) {
  const res = await fetch(`${API}/api/admin/projects`, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not create project.')
}

export async function updateAdminProject(token, id, payload) {
  const res = await fetch(`${API}/api/admin/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not update project.')
}

export async function deleteAdminProject(token, id) {
  const res = await fetch(`${API}/api/admin/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Could not delete project.')
}

export async function createAdminTeamMember(token, payload) {
  const res = await fetch(`${API}/api/admin/team`, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not add team member.')
}

export async function updateAdminTeamMember(token, id, payload) {
  const res = await fetch(`${API}/api/admin/team/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not update team member.')
}

export async function deleteAdminTeamMember(token, id) {
  const res = await fetch(`${API}/api/admin/team/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Could not delete team member.')
}

export async function createAdminBlog(token, payload) {
  const res = await fetch(`${API}/api/admin/blogs`, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not create blog post.')
}

export async function updateAdminBlog(token, id, payload) {
  const res = await fetch(`${API}/api/admin/blogs/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not update blog post.')
}

export async function deleteAdminBlog(token, id) {
  const res = await fetch(`${API}/api/admin/blogs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Could not delete blog post.')
}

export async function uploadAdminImage(token, { file, folder }) {
  const res = await fetch(`${API}/api/admin/upload`, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify({ file, folder }),
  })
  return parseJsonResponse(res, 'Image upload failed.')
}
