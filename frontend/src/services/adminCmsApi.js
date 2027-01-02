const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

async function requestJson(url, { method = 'GET', token, body, fallbackError } = {}) {
  const headers = {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
  }

  let res
  try {
    res = await fetch(url, {
      method,
      cache: 'no-store',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Could not reach the backend server. Please check your connection.')
  }

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {}

  if (!res.ok) {
    const err = new Error(data.error || fallbackError || 'Request failed.')
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const adminSiteConfigApi = {
  get(token) {
    return requestJson(`${API}/api/admin/site-config`, {
      token,
      fallbackError: 'Could not load website settings.',
    })
  },
  async update(token, payload) {
    const res = await requestJson(`${API}/api/admin/site-config`, {
      method: 'PUT',
      token,
      body: payload,
      fallbackError: 'Could not save website settings.',
    })
    if (typeof window !== 'undefined' && res?.config) {
      try {
        window.localStorage.setItem('sa-site-config-cache', JSON.stringify(res.config))
        window.dispatchEvent(new CustomEvent('sa-site-config-sync', { detail: res.config }))
      } catch {
        // ignore storage errors
      }
    }
    return res
  },
}

export const adminMediaApi = {
  list(token) {
    return requestJson(`${API}/api/admin/media`, {
      token,
      fallbackError: 'Could not load media library.',
    })
  },
  upload(token, { file, folder = 'syed-ahmad-digital', originalName = '', altText = '' }) {
    return requestJson(`${API}/api/admin/media`, {
      method: 'POST',
      token,
      body: { file, folder, originalName, altText },
      fallbackError: 'Image upload failed.',
    })
  },
  update(token, id, payload) {
    return requestJson(`${API}/api/admin/media/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: payload,
      fallbackError: 'Could not update image details.',
    })
  },
  replace(token, id, { file, originalName = '' }) {
    return requestJson(`${API}/api/admin/media/${encodeURIComponent(id)}/replace`, {
      method: 'POST',
      token,
      body: { file, originalName },
      fallbackError: 'Could not replace image.',
    })
  },
  remove(token, id, { force = false } = {}) {
    const qs = force ? '?force=1' : ''
    return requestJson(`${API}/api/admin/media/${encodeURIComponent(id)}${qs}`, {
      method: 'DELETE',
      token,
      fallbackError: 'Could not delete image.',
    })
  },
}

export const adminSecurityApi = {
  getOverview(token) {
    return requestJson(`${API}/api/admin/security/overview?t=${Date.now()}`, {
      token,
      fallbackError: 'Could not load security data.',
    })
  },
  setup2FA(token) {
    return requestJson(`${API}/api/admin/security/2fa/setup`, {
      method: 'POST',
      token,
      fallbackError: 'Could not start 2FA setup.',
    })
  },
  enable2FA(token, code) {
    return requestJson(`${API}/api/admin/security/2fa/enable`, {
      method: 'POST',
      token,
      body: { code },
      fallbackError: 'Could not enable 2FA.',
    })
  },
  disable2FA(token, currentPassword) {
    return requestJson(`${API}/api/admin/security/2fa/disable`, {
      method: 'POST',
      token,
      body: { currentPassword },
      fallbackError: 'Could not disable 2FA.',
    })
  },
  logoutAll(token, keepCurrent = true) {
    return requestJson(`${API}/api/admin/security/logout-all`, {
      method: 'POST',
      token,
      body: { keepCurrent },
      fallbackError: 'Could not sign out devices.',
    })
  },
  createUser(token, payload) {
    return requestJson(`${API}/api/admin/security/users`, {
      method: 'POST',
      token,
      body: payload,
      fallbackError: 'Could not create admin user.',
    })
  },
  sendInvitation(token, payload) {
    return requestJson(`${API}/api/admin/security/invitations`, {
      method: 'POST',
      token,
      body: payload,
      fallbackError: 'Could not send invitation.',
    })
  },
  resendInvitation(token, id) {
    return requestJson(`${API}/api/admin/security/invitations/${encodeURIComponent(id)}/resend`, {
      method: 'POST',
      token,
      fallbackError: 'Could not resend invitation.',
    })
  },
  revokeInvitation(token, id) {
    return requestJson(`${API}/api/admin/security/invitations/${encodeURIComponent(id)}/revoke`, {
      method: 'POST',
      token,
      fallbackError: 'Could not revoke invitation.',
    })
  },
  sendUserPasswordReset(token, id) {
    return requestJson(`${API}/api/admin/security/users/${encodeURIComponent(id)}/send-reset`, {
      method: 'POST',
      token,
      fallbackError: 'Could not send password reset link.',
    })
  },
  updateUser(token, id, payload) {
    return requestJson(`${API}/api/admin/security/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: payload,
      fallbackError: 'Could not update dashboard user.',
    })
  },
  revokeUserSessions(token, id) {
    return requestJson(
      `${API}/api/admin/security/users/${encodeURIComponent(id)}/revoke-sessions`,
      {
        method: 'POST',
        token,
        fallbackError: 'Could not revoke user sessions.',
      },
    )
  },
  deleteUser(token, id) {
    return requestJson(`${API}/api/admin/security/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
      fallbackError: 'Could not remove dashboard user.',
    })
  },
  updateSecuritySettings(token, payload) {
    return requestJson(`${API}/api/admin/security/settings`, {
      method: 'PUT',
      token,
      body: payload,
      fallbackError: 'Could not save global security settings.',
    })
  },
  updateTeamMemberProfile(token, id, payload) {
    return requestJson(`${API}/api/admin/security/users/${encodeURIComponent(id)}/profile`, {
      method: 'PATCH',
      token,
      body: payload,
      fallbackError: 'Could not update Team Member profile.',
    })
  },
  runDbHealthCheck(token) {
    return requestJson(`${API}/api/admin/security/db-health`, {
      token,
      fallbackError: 'Could not run database health check.',
    })
  },
  async downloadBackup(token) {
    const res = await fetch(`${API}/api/admin/security/backup`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(data.error || 'Could not export database backup.')
    }
    const blob = await res.blob()
    const stamp = new Date().toISOString().slice(0, 10)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `syed-ahmad-backup-${stamp}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  },
}

export function broadcastSiteSync(key, detail = null) {
  if (typeof window === 'undefined') return
  try {
    const stamp = String(Date.now())
    window.localStorage.setItem(key, stamp)
    window.dispatchEvent(new CustomEvent(key, { detail }))
  } catch {
    // ignore storage errors
  }
}

export function getApiBase() {
  return API
}

