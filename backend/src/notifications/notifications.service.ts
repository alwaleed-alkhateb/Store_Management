import { Injectable } from '@nestjs/common';
import { notFound } from '../common/errors';
import { paginate } from '../common/list';
import { Query, Where } from '../common/query';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly db: DatabaseService) {}

  async list(userId: number, query: Query) {
    const where = new Where().add('user_id = ?', userId);
    if (query.unread === 'true') where.add('is_read = ?', false);
    return paginate(this.db, 'notifications', where, 'id DESC', query);
  }

  async unreadCount(userId: number) {
    return this.db.one('SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND NOT is_read', [userId]);
  }

  async readAll(userId: number) {
    return { updated: await this.db.execute('UPDATE notifications SET is_read = true WHERE user_id = $1 AND NOT is_read', [userId]) };
  }

  async markRead(userId: number, id: number) {
    // user_id in the condition makes other users' notifications look "not found"
    const row = await this.db.one('UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING *', [id, userId]);
    if (!row) throw notFound();
    return row;
  }

  async remove(userId: number, id: number) {
    const deleted = await this.db.execute('DELETE FROM notifications WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!deleted) throw notFound();
    return { deleted: true };
  }
}
