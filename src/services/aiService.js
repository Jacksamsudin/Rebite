const API_URL = 'http://localhost:3000/ai';

export async function tanyaAI(productId, question) {
  if (!productId) {
    throw new Error('ID makanan tidak ditemukan.');
  }

  if (!question.trim()) {
    throw new Error('Pertanyaan tidak boleh kosong.');
  }

  const response = await fetch(
    `${API_URL}/foods/${encodeURIComponent(productId)}/information`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || 'Gagal mendapatkan informasi AI.'
    );
  }

  return result;
}