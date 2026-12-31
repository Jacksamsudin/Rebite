
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const products = [
  {
    nama: 'Nasi Ayam',
    hargaNormal: 20000,
  },
  {
    nama: 'Roti dan Pastry',
    hargaNormal: 10000,
  },
  {
    nama: 'Salad Buah',
    hargaNormal: 15000,
  },
  {
    nama: 'Paket Bento',
    hargaNormal: 25000,
  },
];

async function main() {
  for (const product of products) {
    const result = await prisma.product.updateMany({
      where: {
        nama: product.nama,
      },
      data: {
        hargaNormal: product.hargaNormal,
      },
    });

    if (result.count !== 1) {
      throw new Error(
        `Produk "${product.nama}" ditemukan ${result.count} kali. Periksa data produk.`
      );
    }

    console.log(
      `${product.nama}: harga normal berhasil diperbarui.`
    );
  }

  console.log('Semua harga normal berhasil diperbarui.');
}

main()
  .catch((error) => {
    console.error('Update harga normal gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
