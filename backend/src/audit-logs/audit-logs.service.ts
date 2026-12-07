import { Injectable } from '@nestjs/common';
import { notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Query, Where, intOrUndef, orderBy } from '../common/query';
import { DatabaseService } from '../database/database.service';
import { attachOne } from '../database/relations';

@Injectable()
export class AuditLogsService {
  constructor(private readonly db: DatabaseService) {}

  private load = (rows: any[]) => attachOne(this.db, rows, 'user', 'userId', 'users');

  async list(query: Query) {
    const where = new Where();
    const userId = intOrUndef(query.userId);
    if (userId) where.add('user_id = ?', userId);
    if (query.action) where.add('action = ?', String(query.action));
    if (query.entity) where.add('entity = ?', String(query.entity));
    where.dateRange(query);
    return paginate(this.db, 'audit_logs', where, orderBy(query, ['id', 'createdAt']), query, this.load);
  }

  async get(id: number) {
    const row = await this.db.one('SELECT * FROM audit_logs WHERE id = $1', [id]);
    if (!row) throw notFound();
    await this.load([row]);
    return row;
  }
}
