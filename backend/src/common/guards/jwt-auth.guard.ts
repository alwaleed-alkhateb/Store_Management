import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../../database/database.service';
import type { User } from '../../database/types';
import { IS_PUBLIC } from '../decorators';
import { unauthorized } from '../errors';

/** Global guard: every route needs a valid Bearer token unless it is marked @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly db: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const header: string = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw unauthorized();

    let payload: { id: number; iat: number };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw unauthorized('Session expired, please log in again');
    }

    const user = await this.db.one<User>('SELECT * FROM users WHERE id = $1', [payload.id]);
    if (!user || !user.active) throw unauthorized('Account not found or deactivated');
    if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
      throw unauthorized('Password was changed, please log in again');
    }
    req.user = user;
    return true;
  }
}
