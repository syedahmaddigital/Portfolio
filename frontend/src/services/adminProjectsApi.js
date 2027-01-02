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
    throw new Error(data.error || fallbackError || 'Request failed.')
  }
  return data
}

export const adminProjectsApi = {
  list(token, params = {}) {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '' && value !== 'all') {
        qs.set(key, String(value).trim())
      }
    })
    const query = qs.toString()
    return requestJson(`${API}/api/admin/projects${query ? `?${query}` : ''}`, {
      token,
      fallbackError: 'Could not load projects.',
    })
  },

  create(token, payload) {
    return requestJson(`${API}/api/admin/projects`, {
      method: 'POST',
      token,
      body: payload,
      fallbackError: 'Could not create project.',
    })
  },

  update(token, id, payload) {
    return requestJson(`${API}/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      token,
      body: payload,
      fallbackError: 'Could not update project.',
    })
  },

  patch(token, id, patchPayload) {
    return requestJson(`${API}/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: patchPayload,
      fallbackError: 'Could not update project settings.',
    })
  },

  duplicateAsDraft(token, id) {
    return requestJson(`${API}/api/admin/projects/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
      token,
      fallbackError: 'Could not duplicate project.',
    })
  },

  bulkUpdate(token, { ids, action }) {
    return requestJson(`${API}/api/admin/projects/bulk`, {
      method: 'POST',
      token,
      body: { ids, action },
      fallbackError: 'Bulk update failed.',
    })
  },

  reorder(token, orderedIds) {
    return requestJson(`${API}/api/admin/projects/reorder`, {
      method: 'POST',
      token,
      body: { orderedIds },
      fallbackError: 'Could not save project order.',
    })
  },

  remove(token, id) {
    return requestJson(`${API}/api/admin/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
      fallbackError: 'Could not delete project.',
    })
  },

  uploadImage(token, fileDataUrl, folder = 'syed-ahmad-digital/projects') {
    return requestJson(`${API}/api/admin/upload`, {
      method: 'POST',
      token,
      body: { file: fileDataUrl, folder },
      fallbackError: 'Image upload failed.',
    })
  },

  uploadCover(token, fileDataUrl) {
    return this.uploadImage(token, fileDataUrl, 'syed-ahmad-digital/projects')
  },
}
