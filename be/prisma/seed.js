/**
 * Seed akun demo untuk testing login.
 *
 * Cara jalanin (dari folder be, PowerShell):
 *   node --env-file=.env prisma/seed.js
 *
 * Sifatnya UPSERT berdasarkan email, jadi aman dijalankan berulang
 * dan tidak menghapus data user lain di database bersama.
 */
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEMO_USER = {
  nama: 'Demo ReBite',
  email: 'demo@rebite.test',
  password: process.env.DEMO_USER_PASSWORD,
};

async function main() {
  if (!DEMO_USER.password || DEMO_USER.password.length < 8) {
    throw new Error('Isi DEMO_USER_PASSWORD minimal 8 karakter untuk seed lokal.');
  }
  const password = await bcrypt.hash(DEMO_USER.password, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: {},
    create: {
      nama: DEMO_USER.nama,
      email: DEMO_USER.email,
      password,
    },
    select: { id: true, nama: true, email: true },
  });

  console.log('Seed selesai. Akun demo:');
  console.log(`  email    : ${DEMO_USER.email}`);
  console.log('Gunakan password dari konfigurasi lokal.');
  console.log(`  id       : ${user.id}`);
}

main()
  .catch(() => {
    console.error('Seed gagal. Periksa koneksi dan DEMO_USER_PASSWORD.');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
