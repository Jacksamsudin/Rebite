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
  password: 'Password123!',
};

async function main() {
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
  console.log(`  password : ${DEMO_USER.password}`);
  console.log(`  id       : ${user.id}`);
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
