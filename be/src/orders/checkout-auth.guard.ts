import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

export type CheckoutRequest = Request & { authenticatedUserId?: number };

@Injectable()
export class CheckoutAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<CheckoutRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Silakan masuk sebelum checkout.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<{ sub: number }>(token);
      if (!Number.isInteger(payload.sub) || payload.sub < 1) {
        throw new UnauthorizedException();
      }
      request.authenticatedUserId = payload.sub;
      return true;
    } catch {
      throw new UnauthorizedException('Sesi login tidak valid atau kedaluwarsa.');
    }
  }
}
