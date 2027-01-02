export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export function authHeaders() {
  const token = sessionStorage.getItem('rebite_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function requestApi(path, method = 'GET', body) {
  const response = await fetch(API_URL + path, {
    method,
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new Error(message || 'Server tidak dapat memproses permintaan.');
  }
  return data;
}
