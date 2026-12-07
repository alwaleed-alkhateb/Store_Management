import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { User } from '../database/types';

export const IS_PUBLIC = 'isPublic';
export const ROLES_KEY = 'roles';

export type RoleName = 'Admin' | 'Manager' | 'Cashier';

/** The route needs no login. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** The route is limited to these roles (no decorator = every logged-in user). */
export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles);

export const ADMIN: RoleName[] = ['Admin'];
export const STAFF: RoleName[] = ['Admin', 'Manager'];
export const ALL: RoleName[] = ['Admin', 'Manager', 'Cashier'];

/** The logged-in user (loaded fresh from the database by JwtAuthGuard). */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): User =>
  ctx.switchToHttp().getRequest().user,
);

export type AuthUser = User;
