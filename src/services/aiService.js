import { API_URL, authHeaders } from './api';

export async function tanyaAI(productId, question) {
  if (!productId) {
    throw new Error('ID makanan tidak ditemukan.');
  }

  if (!question.trim()) {
    throw new Error('Pertanyaan tidak boleh kosong.');
  }

  const response = await fetch(
    `${API_URL}/ai/foods/${encodeURIComponent(productId)}/information`,
    {
      method: 'POST',
      headers: {
        ...authHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question }),
    }
  );

  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error(
      'Server AI tidak mengirim JSON. Periksa endpoint backend.'
    );
  }

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || 'Gagal mendapatkan informasi AI.'
    );
  }

  return result;
}
