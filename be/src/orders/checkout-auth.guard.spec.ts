import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CheckoutAuthGuard, CheckoutRequest } from './checkout-auth.guard';

describe('CheckoutAuthGuard', () => {
  let guard: CheckoutAuthGuard;
  let request: CheckoutRequest;
  let jwtService: { verifyAsync: jest.Mock };
  let context: ExecutionContext;

  beforeEach(() => {
    request = { headers: {} } as CheckoutRequest;
    jwtService = { verifyAsync: jest.fn() };
    context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    guard = new CheckoutAuthGuard(jwtService as unknown as JwtService);
  });

  it('rejects requests without a bearer token', async () => {
    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('rejects invalid or expired tokens', async () => {
    request.headers.authorization = 'Bearer expired-token';
    jwtService.verifyAsync.mockRejectedValue(new Error('expired'));

    await expect(guard.canActivate(context)).rejects.toThrow(
      'Sesi login tidak valid atau kedaluwarsa.',
    );
  });

  it('attaches the verified user id from the JWT subject', async () => {
    request.headers.authorization = 'Bearer valid-token';
    jwtService.verifyAsync.mockResolvedValue({ sub: 42 });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.authenticatedUserId).toBe(42);
  });

  it('rejects a token without a valid user id', async () => {
    request.headers.authorization = 'Bearer invalid-subject';
    jwtService.verifyAsync.mockResolvedValue({ sub: 0 });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
