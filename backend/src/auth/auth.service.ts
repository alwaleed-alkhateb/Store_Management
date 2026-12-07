import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '../database/types';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'node:crypto';
import { badRequest, unauthorized } from '../common/errors';
import { DatabaseService } from '../database/database.service';
import { MailService } from '../shared/mail.service';

/** A user without password, reset code or password-change data (safe to send to the client). */
export function publicUser(u: User) {
  const { password, passwordResetCode, passwordResetExpires, passwordChangedAt, ...rest } = u;
  return rest;
}

const hashCode = (c: string) => crypto.createHash('sha256').update(c).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  signToken(user: Pick<User, 'id'>) {
    return this.jwt.sign({ id: user.id });
  }

  session(user: User) {
    return { token: this.signToken(user), user: publicUser(user) };
  }

  private byEmail(email: string) {
    return this.db.one<User>('SELECT * FROM users WHERE email = $1', [email]);
  }

  async login(email: string, password: string) {
    const user = await this.byEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) throw unauthorized('Wrong email or password');
    if (!user.active) throw unauthorized('Your account is deactivated');
    const updated = (await this.db.update<User>('users', user.id, { lastLogin: new Date() }))!;
    return this.session(updated);
  }

  async forgotPassword(email: string) {
    const user = await this.byEmail(email);
    if (user && user.active) {
      const code = String(crypto.randomInt(100000, 1000000));
      await this.db.update('users', user.id, { passwordResetCode: hashCode(code), passwordResetExpires: new Date(Date.now() + 10 * 60 * 1000) });
      await this.mail.send({ to: user.email, subject: 'Your password reset code', text: `Your reset code is ${code}. It expires in 10 minutes.` });
    }
    // Same answer whether or not the email exists.
    return { message: 'If the email exists, a reset code was sent.' };
  }

  async resetPassword(body: { email: string; code: string; newPassword: string }) {
    const user = await this.byEmail(body.email);
    if (!user || !user.passwordResetCode || !user.passwordResetExpires || user.passwordResetExpires < new Date() || user.passwordResetCode !== hashCode(body.code)) {
      throw badRequest('Invalid or expired code');
    }
    const updated = (await this.db.update<User>('users', user.id, {
      password: await bcrypt.hash(body.newPassword, 12),
      passwordChangedAt: new Date(),
      passwordResetCode: null,
      passwordResetExpires: null,
    }))!;
    return this.session(updated);
  }

  async updateMe(userId: number, data: { name?: string; phone?: string | null; avatar?: string | null }) {
    return publicUser((await this.db.update<User>('users', userId, data))!);
  }

  async changeMyPassword(user: User, body: { currentPassword: string; newPassword: string }) {
    if (!(await bcrypt.compare(body.currentPassword, user.password))) {
      throw badRequest('Current password is wrong', [{ field: 'currentPassword', message: 'Wrong password' }]);
    }
    const updated = (await this.db.update<User>('users', user.id, {
      password: await bcrypt.hash(body.newPassword, 12),
      passwordChangedAt: new Date(),
    }))!;
    return this.session(updated);
  }
}
