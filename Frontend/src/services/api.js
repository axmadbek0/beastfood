const DEFAULT_PROD_API = 'https://beastfoodreal.up.railway.app';
const rawBase =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? DEFAULT_PROD_API : '');
export const API_BASE = rawBase.replace(/\/+$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Server xatosi (${res.status})`);
  }
  return data;
}

export const adminApi = {
  // Health check
  getHealth: () => request('/health'),

  // Orders
  getOrders: () => request('/api/admin/orders'),
  updateOrderStatus: (orderId, status) =>
    request(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminName: 'Web Admin' }),
    }),

  // Menu & Stop-list
  getMenu: () => request('/api/admin/menu'),
  createCategory: (payload) =>
    request('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),
  deleteCategory: (id) =>
    request(`/api/admin/categories/${id}`, { method: 'DELETE' }),
  createItem: (payload) =>
    request('/api/admin/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (id, payload) =>
    request(`/api/admin/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleItemStopList: (id) =>
    request(`/api/admin/items/${id}/toggle`, { method: 'PATCH' }),
  deleteItem: (id) =>
    request(`/api/admin/items/${id}`, { method: 'DELETE' }),

  // Stats
  getStats: () => request('/api/admin/stats'),

  // Settings
  getSettings: () => request('/api/admin/settings'),
  updateSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
