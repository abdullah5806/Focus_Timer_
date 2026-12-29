const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';
const AUTH_TOKEN_KEY = 'focustimer.authToken';

async function request(path, options) {
  let response;
  try {
    const headers = { ...options?.headers };
    const token = apiService.getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (error) {
    throw new Error(`Could not connect to FocusTimer server: ${error.message}`, { cause: error });
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    if (response.status === 401 && apiService.getAuthToken()) {
      apiService.clearAuthToken();
      window.dispatchEvent(new Event('focustimer:auth-expired'));
    }
    const error = new Error(data?.error || `Request failed (${response.status}).`);
    error.requiresProfile = Boolean(data?.requiresProfile);
    throw error;
  }

  return data;
}

function jsonBody(data) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  };
}

export const apiService = {
  getAuthToken: () => localStorage.getItem(AUTH_TOKEN_KEY),
  hasAuthToken: () => Boolean(localStorage.getItem(AUTH_TOKEN_KEY)),
  setAuthToken: (token) => localStorage.setItem(AUTH_TOKEN_KEY, token),
  clearAuthToken: () => localStorage.removeItem(AUTH_TOKEN_KEY),

  register: (data) => request('/users/auth/register', jsonBody(data)),
  login: (data) => request('/users/auth/login', jsonBody(data)),
  loginWithGoogle: (data) => request('/users/auth/google', jsonBody(data)),
  logout: () => request('/users/auth/logout', jsonBody({})),

  getUserProfile: () => request('/users/profile'),

  completeSession: (durationMins = 25, sessionType = 'focus') =>
    request('/sessions/complete', jsonBody({ durationMins, sessionType })),

  abortSession: (durationMins = 0, reason = 'Aborted early by user') =>
    request('/sessions/abort', jsonBody({ durationMins, reason })),

  getAnalytics: () => request('/sessions/analytics'),

  getSessionHistory: (limit = 20) =>
    request(`/sessions/history?limit=${encodeURIComponent(limit)}`),

  getShopItems: () => request('/shop/items'),

  purchaseItem: (itemId) =>
    request('/shop/purchase', jsonBody({ itemId })),

  toggleEquipItem: (itemId, equipped) =>
    request('/shop/equip', jsonBody({ itemId, equipped })),

  updateItemPosition: (itemId, posX, posY, gridX = 0, gridY = 0) =>
    request('/shop/position', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, posX, posY, gridX, gridY })
    }),

  getEquippedItems: () => request('/shop/equipped'),

  getBlocklist: () => request('/blocklist'),

  addBlocklistDomain: (domainUrl, category = 'Social Media') =>
    request('/blocklist', jsonBody({ domainUrl, category })),

  toggleBlocklistDomain: (id, isActive) =>
    request(`/blocklist/${encodeURIComponent(id)}/toggle`, jsonBody({ isActive })),

  deleteBlocklistDomain: (id) =>
    request(`/blocklist/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  toggleBlocking: (enable) =>
    request('/blocker/toggle', jsonBody({ enable })),

  getBlockerStatus: () => request('/blocker/status')
};
