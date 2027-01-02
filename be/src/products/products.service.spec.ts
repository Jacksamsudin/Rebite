import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ProductsService', () => {
  const product = {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const service = new ProductsService({ product } as unknown as PrismaService);
  it('membatasi halaman dan menyembunyikan produk nonaktif', async () => {
    await service.getAllProducts({ page: 3, limit: 5 });
    expect(product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 5,
        where: { isAvailable: true },
      }),
    );
    product.findUnique.mockResolvedValue({ isAvailable: false });
    await expect(service.getProductById(5)).rejects.toThrow('tidak tersedia');
  });
  it('menambah dan mengubah produk aktif', async () => {
    const data = {
      nama: 'Roti',
      harga: 2000,
      kategori: 'Kue',
      namaToko: 'Toko',
      alamatToko: 'Bandung',
      stok: 10,
    };
    await service.create(data);
    expect(product.create).toHaveBeenCalledWith({ data });
    await service.update(5, { stok: 8 });
    expect(product.update).toHaveBeenCalledWith({
      where: { id: 5, isAvailable: true },
      data: { stok: 8 },
    });
  });
});
