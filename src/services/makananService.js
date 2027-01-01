const API_URL = 'http://localhost:3000/api/products';
export async function getDaftarMakanan() {
  const response = await fetch(API_URL);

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
    `${API_URL}/${encodeURIComponent(id)}`
  );

  if (response.status === 404) {
    throw new Error('Makanan tidak ditemukan.');
  }

  if (!response.ok) {
    throw new Error('Gagal mengambil detail makanan.');
  }

  return await response.json();
}
