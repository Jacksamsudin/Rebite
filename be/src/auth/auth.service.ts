
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email sudah terdaftar.');
    }

    const password = await bcrypt.hash(dto.password, SALT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        nama: dto.nama.trim(),
        email,
        password,
        telepon: dto.telepon?.trim() || null,
      },
      select: {
        id: true,
        nama: true,
        email: true,
        telepon: true,
        createdAt: true,
      },
    });

    const accessToken = await this.signToken(user.id, user.email);

    return {
      accessToken,
      user,
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const passwordValid = await bcrypt.compare(
      dto.password,
      user.password,
    );

    if (!passwordValid) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const accessToken = await this.signToken(user.id, user.email);

    return {
      accessToken,
      user: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        telepon: user.telepon,
      },
    };
  }

  private signToken(userId: number, email: string) {
    return this.jwtService.signAsync({
      sub: userId,
      email,
    });
  }
}
