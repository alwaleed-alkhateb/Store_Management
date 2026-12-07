import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { User } from '../database/types';
import { CurrentUser, Public } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { AuthService, publicUser } from './auth.service';
import { changePasswordSchema, forgotSchema, loginSchema, resetSchema, updateMeSchema } from './auth.schemas';

// Login, forgot and reset are limited to 30 tries per 15 minutes per IP
const LIMIT = { default: { limit: 30, ttl: 15 * 60 * 1000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle(LIMIT)
  @Post('login')
  @HttpCode(200)
  login(@Body(zod(loginSchema)) body: { email: string; password: string }) {
    return this.auth.login(body.email, body.password);
  }

  @Public()
  @Throttle(LIMIT)
  @Post('forgot-password')
  @HttpCode(200)
  forgot(@Body(zod(forgotSchema)) body: { email: string }) {
    return this.auth.forgotPassword(body.email);
  }

  @Public()
  @Throttle(LIMIT)
  @Post('reset-password')
  @HttpCode(200)
  reset(@Body(zod(resetSchema)) body: { email: string; code: string; newPassword: string }) {
    return this.auth.resetPassword(body);
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout() {
    return { message: 'Logged out' };
  }

  @Get('me')
  me(@CurrentUser() user: User) {
    return publicUser(user);
  }

  @Patch('me')
  updateMe(@CurrentUser() user: User, @Body(zod(updateMeSchema)) body: any) {
    return this.auth.updateMe(user.id, body);
  }

  @Patch('me/password')
  changePassword(@CurrentUser() user: User, @Body(zod(changePasswordSchema)) body: { currentPassword: string; newPassword: string }) {
    return this.auth.changeMyPassword(user, body);
  }
}
