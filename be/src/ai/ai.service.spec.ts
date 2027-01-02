import { AiService } from './ai.service';
import { ProductsService } from '../products/products.service';
import { ConfigService } from '@nestjs/config';

describe('AI informasi makanan', () => {
  const products = {
    getProductById: jest
      .fn()
      .mockResolvedValue({ id: 2, nama: 'Roti', deskripsi: 'Roti tawar' }),
  };
  const config = {
    get: (key: string) =>
      key === 'GROQ_API_URL'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'test',
  };
  const create = () =>
    new AiService(
      config as unknown as ConfigService,
      products as unknown as ProductsService,
    );
  afterEach(() => {
    jest.restoreAllMocks();
  });
  it('menggabungkan pertanyaan identik dan memberi batas waktu', async () => {
    const service = create();
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        Response.json({ choices: [{ message: { content: 'Jawaban' } }] }),
      );
    const ask = () => service.getFoodInformation(2, { question: 'Roti apa?' });
    const answers = await Promise.all([ask(), ask()]);
    expect(answers[0]).toMatchObject({ source: 'ai', answer: 'Jawaban' });
    expect(answers[1]).toEqual(answers[0]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });
  it('tidak mengirim pertanyaan berisi kontak pribadi', async () => {
    const spy = jest.spyOn(global, 'fetch').mockRejectedValue(new Error());
    const result = await create().getFoodInformation(2, {
      question: 'Kirim ke contoh@example.test',
    });
    expect(result.source).toBe('fallback');
    expect(spy).not.toHaveBeenCalled();
  });
  it('memakai deskripsi jika terjadi timeout', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('timeout'));
    await expect(
      create().getFoodInformation(2, { question: 'Apa?' }),
    ).resolves.toMatchObject({ source: 'fallback', answer: 'Roti tawar' });
  });
});
