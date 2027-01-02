import { API_URL } from './api';

export function loginUser(email, password) {
  return authenticate('login', { email, password });
}

export function registerUser(nama, email, password) {
  return authenticate('register', { nama, email, password });
}

async function authenticate(action, body) {
  const response = await fetch(`${API_URL}/auth/${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message;

    throw new Error(message || 'Permintaan gagal. Silakan coba kembali.');
  }

  if (!data.accessToken) {
    throw new Error('Server tidak memberikan access token.');
  }

  return data;
}

export async function getCurrentUser(token) {
  const response = await fetch(`${API_URL}/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Gagal mengambil data pengguna.');
  }

  return data;
}
