import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { ProductsService } from '../products/products.service';
import { FoodInformationDto } from '../products/dto/food-information.dto';
 
@Injectable()
export class AiService {
  constructor(
    private readonly configService: ConfigService,
    private readonly productsService: ProductsService,
  ) {}

  async getFoodInformation(
    productId: number,
    dto: FoodInformationDto,
  ) {
    const product =
      await this.productsService.getProductById(productId);

    const apiKey =
      this.configService.get<string>('AI_API_KEY');

    const apiUrl =
      this.configService.get<string>('AI_API_URL');

    const model =
      this.configService.get<string>('AI_MODEL');

    if (!apiKey || !apiUrl || !model) {
      throw new InternalServerErrorException(
        'Konfigurasi AI belum lengkap',
      );
    }

    const prompt = `
Kamu adalah asisten informasi makanan pada aplikasi Rebite.

Informasi makanan:
Nama: ${product.nama}
Kategori: ${product.kategori}
Deskripsi: ${product.deskripsi}
Harga: Rp${product.harga}
Stok: ${product.stok}
Nama toko: ${product.namaToko}
Alamat toko: ${product.alamatToko}

Pertanyaan pengguna:
${dto.question}

Ketentuan:
- Jawab dalam bahasa Indonesia.
- Gunakan informasi produk sebagai konteks.
- Jangan mengarang kandungan gizi, bahan, atau kalori.
- Jika informasi tidak tersedia, katakan bahwa datanya belum tersedia.
- Berikan jawaban yang ringkas dan mudah dipahami.
`;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'Kamu adalah asisten informasi makanan Rebite.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.4,
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        throw new Error('Groq API request failed');
      }

      const result = await response.json();

      const answer =
        result.choices?.[0]?.message?.content;

      if (typeof answer !== 'string' || !answer.trim()) {
        throw new Error('Jawaban AI kosong');
      }

      return {
        productId: product.id,
        namaMakanan: product.nama,
        answer: answer.trim(),
      };
    } catch {
      throw new ServiceUnavailableException(
        'Layanan AI sedang tidak tersedia. Silakan coba lagi.',
      );
    }
  }
}    