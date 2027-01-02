import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

it('menyimpan hash dan mengembalikan profil tanpa password saat login', async () => {
  const user = {
    findUnique: jest.fn(),
    create: jest.fn().mockResolvedValue({ id: 4, email: 'nama@example.com' }),
  };
  const jwt = { signAsync: jest.fn().mockResolvedValue('token') };
  const service = new AuthService(
    { user } as unknown as PrismaService,
    jwt as unknown as JwtService,
  );
  const dto = {
    nama: 'Nama',
    email: 'Nama@example.com',
    password: 'contoh-rahasia',
  };
  await service.register(dto);
  const data = user.create.mock.calls[0][0].data;
  expect(data.password).not.toBe(dto.password);
  expect(data.email).toBe('nama@example.com');
  user.findUnique.mockResolvedValue({ ...data, id: 4 });
  const login = await service.login(dto);
  expect(login.user).not.toHaveProperty('password');
  expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 4, email: data.email });
  await expect(
    service.login({ ...dto, password: 'password-salah' }),
  ).rejects.toThrow(UnauthorizedException);
});
