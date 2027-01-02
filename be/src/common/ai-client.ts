import { ConfigService } from '@nestjs/config';

// Jika ada indikasi data pribadi atau kredensial, gunakan jawaban lokal.
export function containsPrivateData(text: string) {
  return /@|https?:|postgres(?:ql)?:|gsk_|sk-|eyJ[\w-]+\.|(?:\d[\s().+-]*){8,}|\b(?:alamat|nama saya|nama lengkap|nomor|telepon|whatsapp|email|kata sandi|password|token|bearer|api[_ ]?key|pin|otp|rekening|nik|ktp|kartu kredit|saya tinggal|saya bernama)\b/i.test(
    text,
  );
}

export class AiClient {
  private cache = new Map<string, { until: number; result: Promise<string> }>();

  constructor(private readonly config: ConfigService) {}

  async chat(
    system: string,
    prompt: string,
    options: { json?: boolean; scope?: number } = {},
  ) {
    const apiKey = this.config.get<string>('GROQ_API_KEY');
    const url = this.config.get<string>('GROQ_API_URL');
    const model = this.config.get<string>('GROQ_MODEL');
    if (
      !apiKey?.trim() ||
      !model ||
      !url ||
      new URL(url).origin !== 'https://api.groq.com'
    ) {
      throw new Error('Konfigurasi Groq belum sesuai');
    }
    const body = JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
      max_completion_tokens: options.json ? 1200 : 700,
      ...(model.startsWith('openai/gpt-oss-')
        ? { reasoning_effort: 'low' }
        : {}),
      ...(options.json ? { response_format: { type: 'json_object' } } : {}),
    });
    // Scope hanya dipakai di memori lokal untuk memisahkan cache pengguna.
    const key = JSON.stringify([options.scope, body]);
    const previous = this.cache.get(key);
    if (previous && previous.until > Date.now()) return previous.result;
    if (this.cache.size >= 100)
      this.cache.delete(this.cache.keys().next().value!);

    const result = fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body,
      signal: AbortSignal.timeout(10000),
    }).then(async (response) => {
      if (!response.ok) throw new Error('Groq tidak tersedia');
      const data = await response.json();
      const choice = data?.choices?.[0];
      const text = choice?.message?.content;
      if (
        choice?.finish_reason === 'length' ||
        typeof text !== 'string' ||
        !text.trim()
      ) {
        throw new Error('Jawaban Groq tidak lengkap');
      }
      return text.trim();
    });
    this.cache.set(key, { until: Date.now() + 60000, result });
    try {
      return await result;
    } catch (error) {
      this.cache.delete(key);
      throw error;
    }
  }
}
