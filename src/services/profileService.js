const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

const TOKEN_KEY = 'rebite-token';
// Key yang dipakai halaman login (authService Tegar)
const SESSION_TOKEN_KEY = 'rebite_token';
const SESSION_USER_KEY = 'rebite_user';
const PROFILE_KEY = 'rebite-profile';
const AVATAR_KEY = 'rebite-avatar';

const DEFAULT_PROFILE = {
  id: null,
  nama: 'Dadang Kornelo',
  email: 'dangkon@opsec.com',
  telepon: '08236767676',
  foto: null,
};

export class ProfileError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ProfileError';
    this.status = status;
  }
}

export function getToken() {
  return (
    sessionStorage.getItem(SESSION_TOKEN_KEY) ||
    localStorage.getItem(TOKEN_KEY)
  );
}

export function setToken(token) {
  sessionStorage.setItem(SESSION_TOKEN_KEY, token);
}

export function clearToken() {
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

export function isBackendMode() {
  return Boolean(getToken());
}

function normalizeProfile(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROFILE };
  }

  return {
    id: raw.id ?? null,
    nama: raw.nama ?? raw.name ?? DEFAULT_PROFILE.nama,
    email: raw.email ?? DEFAULT_PROFILE.email,
    telepon: raw.telepon ?? raw.phone ?? '',
    foto: raw.foto ?? null,
  };
}

function readLocalProfile() {
  const saved = localStorage.getItem(PROFILE_KEY);

  if (saved) {
    try {
      return normalizeProfile(JSON.parse(saved));
    } catch {
      localStorage.removeItem(PROFILE_KEY);
    }
  }

  return { ...DEFAULT_PROFILE };
}

function writeLocalProfile(profile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

function delay(ms = 250) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function request(path, options = {}) {
  const token = getToken();
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new ProfileError('Tidak bisa terhubung ke server.', 0);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(' ')
      : data?.message ?? 'Terjadi kesalahan pada server.';

    throw new ProfileError(message, response.status);
  }

  return data;
}

export async function getProfile() {
  if (!isBackendMode()) {
    await delay();
    return readLocalProfile();
  }

  const data = await request('/users/me');
  return normalizeProfile(data);
}

export async function updateProfile(payload) {
  const profile = normalizeProfile(payload);

  if (!isBackendMode()) {
    await delay();
    writeLocalProfile(profile);
    return profile;
  }

  const data = await request('/users/me', {
    method: 'PATCH',
    body: JSON.stringify({
      nama: profile.nama,
      email: profile.email,
      telepon: profile.telepon,
    }),
  });

  return normalizeProfile(data);
}

export function getAvatar() {
  return localStorage.getItem(AVATAR_KEY);
}

export function saveAvatar(dataUrl) {
  if (dataUrl) {
    localStorage.setItem(AVATAR_KEY, dataUrl);
  } else {
    localStorage.removeItem(AVATAR_KEY);
  }
}
