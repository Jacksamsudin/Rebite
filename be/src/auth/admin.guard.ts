import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const { user } = context.switchToHttp().getRequest();
    return (process.env.ADMIN_USER_IDS || '')
      .split(',')
      .some((id) => id.trim() === String(user.userId));
  }
}
