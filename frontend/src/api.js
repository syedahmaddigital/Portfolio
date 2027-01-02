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

function toCategorySlug(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function mergeLiveProjectWithFallback(item, fallbackList = []) {
  if (!item) return null
  const match = fallbackList.find(
    (fb) =>
      fb.slug === item.slug ||
      (Array.isArray(fb.legacySlugs) && fb.legacySlugs.includes(item.slug)),
  )
  const desktopImage = item.desktopImage || item.coverImage || match?.coverImage || ''
  const isCustomDesktop = Boolean(match?.coverImage && desktopImage && desktopImage !== match.coverImage)
  const technologies =
    Array.isArray(item.technologies) && item.technologies.length
      ? item.technologies
      : Array.isArray(item.tags) && item.tags.length
        ? item.tags
        : match?.techStack || []

  const categorySlug = toCategorySlug(item.category)
  const categories =
    Array.isArray(item.categories) && item.categories.length
      ? item.categories
      : Array.from(new Set([categorySlug, ...(match?.categories || [])].filter(Boolean)))

  return {
    ...(match || {}),
    ...item,
    _id: item._id || item.id || match?._id || item.slug,
    id: item.id || item._id || match?._id || item.slug,
    coverImage: desktopImage,
    desktopImage,
    coverSrcSet: isCustomDesktop ? undefined : match?.coverSrcSet,
    featuredImage: isCustomDesktop ? desktopImage : match?.featuredImage,
    mobileImage: item.mobileImage || match?.mobileImage || '',
    mobileSrcSet: item.mobileImage && item.mobileImage !== match?.mobileImage ? undefined : match?.mobileSrcSet,
    gallery: Array.isArray(item.gallery) ? item.gallery.filter(Boolean) : [],
    technologies,
    techStack: technologies,
    tags: technologies,
    categories,
    deliverables: Array.isArray(item.deliverables) ? item.deliverables : match?.deliverables || [],
    features:
      Array.isArray(item.deliverables) && item.deliverables.length
        ? item.deliverables
        : match?.features || [],
    goal: item.fullDescription || item.workSummary || item.shortDescription || item.goal || match?.goal || '',
    shortDescription: item.shortDescription || item.workSummary || item.goal || match?.shortDescription || '',
    fullDescription: item.fullDescription || item.workSummary || match?.fullDescription || '',
    challenge: item.challenge || match?.challenge || '',
    solution: item.solution || match?.solution || '',
    result: item.result || match?.result || '',
    live: item.live !== undefined ? item.live : match?.live || '',
    featured: item.featured !== undefined ? Boolean(item.featured) : Boolean(match?.featured),
    showInHeroSlider:
      item.showInHeroSlider !== undefined ? Boolean(item.showInHeroSlider) : Boolean(match?.showInHeroSlider),
  }
}

/* Fetches live published projects from the backend API; falls back cleanly to bundled projects when offline. */
export async function fetchProjects(fallback = []) {
  try {
    const res = await fetch(`${API}/api/projects`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return fallback
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return fallback
    const data = await res.json()
    if (!Array.isArray(data) || data.length === 0) return fallback
    return data.map((item) => mergeLiveProjectWithFallback(item, fallback)).filter(Boolean)
  } catch {
    return fallback
  }
}

export async function fetchProjectBySlug(slug, fallback = []) {
  if (!slug) return null
  try {
    const res = await fetch(`${API}/api/projects/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return null
    const data = await res.json()
    return mergeLiveProjectWithFallback(data, fallback)
  } catch {
    return null
  }
}

export async function fetchTeamMembers(fallback = []) {
  try {
    const res = await fetch(`${API}/api/team`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return fallback
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return fallback
    const data = await res.json()
    if (!Array.isArray(data) || data.length === 0) return fallback
    return data
  } catch {
    return fallback
  }
}

export async function fetchPublicServices(fallback = []) {
  try {
    const res = await fetch(`${API}/api/services`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return fallback
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return fallback
    const data = await res.json()
    if (!Array.isArray(data?.categories) || data.categories.length === 0) return fallback
    return data.categories
  } catch {
    return fallback
  }
}

export async function fetchPublicServiceBySlug(slug) {
  if (!slug) return null
  try {
    const res = await fetch(`${API}/api/services/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return null
    const data = await res.json()
    return data?.service || null
  } catch {
    return null
  }
}

export async function fetchSiteConfig() {
  try {
    const res = await fetch(`${API}/api/site-config?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return null
    const data = await res.json()
    return data?.config || null
  } catch {
    return null
  }
}

export async function fetchPublicBlogs() {
  try {
    const res = await fetch(`${API}/api/blogs`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return []
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return []
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export async function fetchPublicBlogBySlug(slug) {
  if (!slug) return null
  try {
    const res = await fetch(`${API}/api/blogs/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return null
    const data = await res.json()
    return data?.blog || null
  } catch {
    return null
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

export async function verifyAdmin2FA({ tempToken, code }) {
  const res = await fetch(`${API}/api/auth/login/2fa`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ tempToken, code }),
  })
  return parseJsonResponse(res, 'Invalid 2FA verification code.')
}

export async function requestPasswordReset(email) {
  const res = await fetch(`${API}/api/auth/forgot-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email }),
  })
  return parseJsonResponse(res, 'Could not request password recovery code.')
}

export async function completePasswordReset({ email, code, newPassword }) {
  const res = await fetch(`${API}/api/auth/reset-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email, code, newPassword }),
  })
  return parseJsonResponse(res, 'Could not reset password.')
}

export async function fetchInvitationDetails(inviteToken) {
  const res = await fetch(`${API}/api/auth/invitations/${encodeURIComponent(inviteToken)}`, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  })
  return parseJsonResponse(res, 'Invitation link is invalid or has expired.')
}

export async function acceptInvitation({ token, password }) {
  const res = await fetch(`${API}/api/auth/invitations/accept`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ token, password }),
  })
  return parseJsonResponse(res, 'Could not accept invitation.')
}

export async function fetchAdminProfile(token) {
  const res = await fetch(`${API}/api/auth/me`, {
    cache: 'no-store',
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

export async function updateOwnAdminProfile(token, payload) {
  const res = await fetch(`${API}/api/auth/profile`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not update profile.')
}

export async function fetchAdminOverview(token) {
  const res = await fetch(`${API}/api/admin/overview`, {
    cache: 'no-store',
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Could not load admin dashboard data.')
}

export async function updateAdminInquiryStatus(token, id, status) {
  return patchAdminInquiry(token, id, { status })
}

export async function patchAdminInquiry(token, id, payload) {
  const res = await fetch(`${API}/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not update inquiry.')
}

export async function clearAdminSpamInquiries(token) {
  const res = await fetch(`${API}/api/admin/messages/spam/clear`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
  return parseJsonResponse(res, 'Could not clear spam inquiries.')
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

export async function patchAdminTeamMember(token, id, payload) {
  const res = await fetch(`${API}/api/admin/team/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  return parseJsonResponse(res, 'Could not update team member.')
}

export async function reorderAdminTeamMembers(token, orderedIds) {
  const res = await fetch(`${API}/api/admin/team/reorder`, {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify({ orderedIds }),
  })
  return parseJsonResponse(res, 'Could not save team display order.')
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
