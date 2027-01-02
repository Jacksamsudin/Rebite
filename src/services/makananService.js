import { API_URL } from './api';

export async function getDaftarMakanan(page = 1, search = '', kategori = 'Semua') {
  const query = new URLSearchParams({ page, limit: 20 });
  if (search.trim()) query.set('search', search.trim());
  if (kategori !== 'Semua') query.set('kategori', kategori);
  const response = await fetch(`${API_URL}/products?${query}`);

  if (!response.ok) {
    throw new Error('Gagal mengambil daftar makanan.');
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    throw new Error('Format data makanan tidak valid.');
  }

  return data;
}

export async function getMakananById(id) {
  if (!id) {
    throw new Error('ID makanan tidak ditemukan.');
  }

  const response = await fetch(
    `${API_URL}/products/${encodeURIComponent(id)}`
  );

  if (response.status === 404) {
    throw new Error('Makanan tidak ditemukan.');
  }

  if (!response.ok) {
    throw new Error('Gagal mengambil detail makanan.');
  }

  return await response.json();
}
