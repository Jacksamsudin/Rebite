const { PrismaClient } = require('@prisma/client');

const products = require('../../public/makanan.json');

async function seedProducts(prisma) {
  for (const item of products) {
    const existing = await prisma.product.findFirst({
      where: { nama: item.nama },
      select: { id: true, hargaNormal: true },
    });
    if (!existing) {
      await prisma.product.create({
        data: {
          nama: item.nama,
          kategori: item.kategori,
          harga: item.hargaDiskon,
          hargaNormal: item.hargaNormal,
          deskripsi: item.deskripsi,
          stok: item.stok,
          namaToko: item.penjual,
          alamatToko: item.lokasi,
        },
      });
    } else if (existing.hargaNormal === null) {
      await prisma.product.updateMany({
        where: { id: existing.id, hargaNormal: null },
        data: { hargaNormal: item.hargaNormal },
      });
    }
  }
}

module.exports = { seedProducts };
if (require.main === module) {
  const prisma = new PrismaClient();
  seedProducts(prisma)
    .then(() => console.log('Seed produk selesai.'))
    .catch(() => {
      console.error('Seed produk gagal. Periksa koneksi dan skema.');
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
