import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

const PROFILE_SELECT = {
  id: true,
  nama: true,
  email: true,
  telepon: true,
  foto: true,
  createdAt: true,
} as const;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: PROFILE_SELECT,
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    return user;
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const otherUser = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (otherUser && otherUser.id !== userId) {
        throw new ConflictException('Email sudah dipakai user lain.');
      }
    }

    const data: { nama?: string; email?: string; telepon?: string | null } = {};

    if (dto.nama !== undefined) {
      data.nama = dto.nama.trim();
    }

    if (dto.email !== undefined) {
      data.email = dto.email.trim().toLowerCase();
    }

    if (dto.telepon !== undefined) {
      data.telepon = dto.telepon.trim() || null;
    }

    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data,
        select: PROFILE_SELECT,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('Email sudah dipakai user lain.');
      }

      throw error;
    }
  }
}
