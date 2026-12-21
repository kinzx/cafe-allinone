import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request } from 'express';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * Simple in-memory rate limiter for sensitive endpoints (e.g. PIN login).
 * Limits each client IP to maxRequests per windowMs.
 */
@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly maxRequests = 10;
  private readonly windowMs = 60_000;

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const forwarded =
      req.headers['cf-connecting-ip'] ?? req.headers['x-forwarded-for'];
    const clientIp =
      (Array.isArray(forwarded)
        ? forwarded[0]
        : forwarded?.split(',')[0]
      )?.trim() ||
      req.ip ||
      'unknown';

    const now = Date.now();
    const existing = this.store.get(clientIp);

    if (!existing || now > existing.resetAt) {
      this.store.set(clientIp, { count: 1, resetAt: now + this.windowMs });
      return true;
    }

    if (existing.count >= this.maxRequests) {
      throw new HttpException(
        'Terlalu banyak percobaan login. Silakan tunggu 1 menit lalu coba lagi.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    existing.count += 1;
    return true;
  }
}
