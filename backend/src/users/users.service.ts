import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { publicUser } from '../auth/auth.service';
import { badRequest, notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Paginated } from '../common/paginated';
import { Query, Where, boolOrUndef, orderBy } from '../common/query';
import { DatabaseService } from '../database/database.service';
import type { User } from '../database/types';

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  async list(query: Query) {
    const where = new Where().search(query.search, ['name', 'email']);
    if (['Admin', 'Manager', 'Cashier'].includes(query.role)) where.add('role = ?', query.role);
    const active = boolOrUndef(query.active);
    if (active !== undefined) where.add('active = ?', active);
    const order = orderBy(query, ['id', 'name', 'email', 'role', 'createdAt', 'lastLogin']);
    const page = await paginate(this.db, 'users', where, order, query);
    return new Paginated((page.rows as User[]).map(publicUser), page.meta);
  }

  async get(id: number) {
    const u = await this.db.one<User>('SELECT * FROM users WHERE id = $1', [id]);
    if (!u) throw notFound();
    return publicUser(u);
  }

  async create(body: any) {
    return publicUser(await this.db.insert<User>('users', { ...body, password: await bcrypt.hash(body.password, 12) }));
  }

  /** Updates a user, 404 when the id does not exist. */
  private async change(id: number, data: object) {
    const u = await this.db.update<User>('users', id, data);
    if (!u) throw notFound('Record not found');
    return publicUser(u);
  }

  async update(id: number, currentUserId: number, data: any) {
    if (id === currentUserId && ((data.role && data.role !== 'Admin') || data.active === false)) {
      throw badRequest('You cannot remove your own admin access');
    }
    return this.change(id, data);
  }

  async remove(id: number, currentUserId: number) {
    if (id === currentUserId) throw badRequest('You cannot delete your own account');
    // 409 (see exception filter) when the user has history: deactivate instead
    if (!(await this.db.execute('DELETE FROM users WHERE id = $1', [id]))) throw notFound('Record not found');
    return { deleted: true };
  }

  async setPassword(id: number, newPassword: string) {
    await this.change(id, { password: await bcrypt.hash(newPassword, 12), passwordChangedAt: new Date() });
    return { message: 'Password changed' };
  }

  async setActive(id: number, currentUserId: number, active: boolean) {
    if (id === currentUserId && !active) throw badRequest('You cannot deactivate your own account');
    return this.change(id, { active });
  }
}
