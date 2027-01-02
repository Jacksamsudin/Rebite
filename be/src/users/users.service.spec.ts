import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('Profil', () => {
  const user = { findUnique: jest.fn(), update: jest.fn() };
  const service = new UsersService({ user } as unknown as PrismaService);
  it('menolak email yang dipakai akun lain', async () => {
    user.findUnique
      .mockResolvedValueOnce({ id: 5 })
      .mockResolvedValueOnce({ id: 8 });
    await expect(
      service.updateProfile(5, { email: 'nama@example.com' }),
    ).rejects.toThrow(ConflictException);
    expect(user.update).not.toHaveBeenCalled();
  });
  it('mengizinkan pengguna mengosongkan telepon sendiri', async () => {
    user.findUnique.mockResolvedValueOnce({ id: 5 });
    await service.updateProfile(5, { telepon: '' });
    expect(user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 5 }, data: { telepon: null } }),
    );
  });
});
