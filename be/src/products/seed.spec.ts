import { createRequire } from 'node:module';

const { seedProducts } = createRequire(__filename)(
  '../../prisma/seed-products.js',
);

it('mengisi katalog kosong dan mempertahankan stok serta harga saat dijalankan ulang', async () => {
  const rows: Array<{ nama: string; stok: number; harga: number }> = [];
  const product = {
    findFirst: jest.fn(({ where }) =>
      rows.find((item) => item.nama === where.nama),
    ),
    create: jest.fn(({ data }) => rows.push(data)),
    updateMany: jest.fn(),
  };
  await seedProducts({ product });
  expect(rows).toHaveLength(4);
  rows[0].stok = 0;
  rows[0].harga = 12345;
  await seedProducts({ product });
  expect(rows).toHaveLength(4);
  expect(rows[0]).toMatchObject({ stok: 0, harga: 12345 });
  expect(product.updateMany).not.toHaveBeenCalled();
});
