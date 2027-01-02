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

export const adminServicesApi = {
  list(token) {
    return requestJson(`${API}/api/admin/services`, {
      token,
      fallbackError: 'Could not load services.',
    })
  },
  createService(token, payload) {
    return requestJson(`${API}/api/admin/services`, {
      method: 'POST',
      token,
      body: payload,
      fallbackError: 'Could not add service.',
    })
  },
  updateService(token, id, payload) {
    return requestJson(`${API}/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'PUT',
      token,
      body: payload,
      fallbackError: 'Could not update service.',
    })
  },
  patchService(token, id, payload) {
    return requestJson(`${API}/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: payload,
      fallbackError: 'Could not update service.',
    })
  },
  reorderServices(token, orderedIds) {
    return requestJson(`${API}/api/admin/services/reorder`, {
      method: 'POST',
      token,
      body: { orderedIds },
      fallbackError: 'Could not save service order.',
    })
  },
  deleteService(token, id) {
    return requestJson(`${API}/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
      fallbackError: 'Could not delete service.',
    })
  },
  createCategory(token, payload) {
    return requestJson(`${API}/api/admin/service-categories`, {
      method: 'POST',
      token,
      body: payload,
      fallbackError: 'Could not create category.',
    })
  },
  updateCategory(token, id, payload) {
    return requestJson(`${API}/api/admin/service-categories/${encodeURIComponent(id)}`, {
      method: 'PUT',
      token,
      body: payload,
      fallbackError: 'Could not update category.',
    })
  },
  patchCategory(token, id, payload) {
    return requestJson(`${API}/api/admin/service-categories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: payload,
      fallbackError: 'Could not update category.',
    })
  },
  reorderCategories(token, orderedIds) {
    return requestJson(`${API}/api/admin/service-categories/reorder`, {
      method: 'POST',
      token,
      body: { orderedIds },
      fallbackError: 'Could not save category order.',
    })
  },
  deleteCategory(token, id) {
    return requestJson(`${API}/api/admin/service-categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
      fallbackError: 'Could not delete category.',
    })
  },
}
