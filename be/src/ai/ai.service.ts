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
  ) { }

  async getRecommendations() {
    const products =
      await this.productsService.getProductsForRecommendation();

    if (products.length === 0) {
      return {
        recommendations: [],
      };
    }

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
Kamu adalah AI Recommendation pada aplikasi ReBite.

Tugas:
Pilih maksimal 5 produk terbaik dari daftar produk yang diberikan.

DATA PRODUK:
${JSON.stringify(products)}

ATURAN WAJIB:
1. Hanya pilih produk yang terdapat dalam DATA PRODUK.
2. Jangan mengubah ID, nama, kategori, harga, hargaNormal, atau stok produk.
3. Prioritaskan produk dengan harga terjangkau.
4. Pertimbangkan diskon berdasarkan harga dan hargaNormal.
5. Pastikan produk memiliki stok lebih dari 0.
6. Berikan rekomendasi yang bervariasi berdasarkan kategori jika memungkinkan.
7. Setiap alasan rekomendasi HARUS sesuai dengan data produk yang memiliki ID tersebut.
8. Jangan pernah menyebut kategori produk lain.
9. Jangan menyebut harga, diskon, atau stok yang berbeda dari DATA PRODUK.
10. Jangan mengarang informasi yang tidak tersedia.
11. Gunakan bahasa Indonesia yang singkat, natural, dan mudah dipahami.

ATURAN PENULISAN REASON:
- Sebutkan alasan berdasarkan harga, diskon, stok, atau kategori produk yang sebenarnya.
- Pastikan kategori yang disebutkan sama persis dengan kategori produk.
- Jika produk memiliki diskon, gunakan persentase diskon yang benar.
- Jika tidak memiliki diskon, jangan menyebutkan diskon.
- Jika stok tersedia, boleh menyebutkan bahwa stok masih tersedia.
- Jangan membandingkan produk dengan kategori lain secara sembarangan.

CONTOH:
Jika produk:
{
  "id": 1,
  "nama": "Paket Bento",
  "kategori": "Makanan Berat",
  "harga": 20000,
  "hargaNormal": 25000,
  "stok": 12
}

Maka reason yang benar:
"Harga Rp20.000 dengan diskon 20%, stok tersedia, cocok untuk kategori Makanan Berat."

FORMAT JAWABAN WAJIB JSON:
{
  "recommendations": [
    {
      "id": 1,
      "reason": "Alasan rekomendasi sesuai data produk."
    }
  ]
}

Jangan memberikan teks atau markdown di luar JSON.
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
                'Kamu adalah AI Recommendation ReBite. Jawab hanya menggunakan data produk yang diberikan.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          response_format: {
            type: 'json_object',
          },
          temperature: 0.3,
          max_tokens: 800,
        }),
      });

      if (!response.ok) {
        const errorDetails = await response.text();

        console.error('Groq Status:', response.status);
        console.error('Groq Response:', errorDetails);

        throw new Error(`Groq API Error: ${response.status}`);
      }

      const result = await response.json();

      const answer =
        result.choices?.[0]?.message?.content;

      if (typeof answer !== 'string' || !answer.trim()) {
        throw new Error('Jawaban AI kosong');
      }

      const parsed = JSON.parse(answer);

      const productMap = new Map(
        products.map((product) => [product.id, product]),
      );

      const recommendations = Array.isArray(
        parsed.recommendations,
      )
        ? parsed.recommendations
          .filter(
            (item: { id: number | string; reason?: string }) =>
              productMap.has(Number(item.id)),
          )
          .slice(0, 5)
          .map((item: { id: number | string; reason?: string }) => ({
            ...productMap.get(Number(item.id)),
            reason:
              typeof item.reason === 'string'
                ? item.reason
                : 'Direkomendasikan oleh ReBite AI.',
          }))
        : [];

      return {
        recommendations,
      };
    } catch (error) {
      console.error('AI Recommendation Error:', error);

      throw new ServiceUnavailableException(
        'ReBite AI sedang tidak tersedia. Silakan coba lagi.',
      );
    }
  }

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