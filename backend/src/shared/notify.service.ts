import { Injectable } from '@nestjs/common';
import { Db } from '../database/pool';
import type { NotificationType, Role } from '../database/types';

@Injectable()
export class NotifyService {
  /** Creates a notification for every active user with one of the given roles. `db` can be a transaction. */
  async notifyRoles(db: Db, roles: Role[], n: { type: NotificationType; message: string; link?: string }) {
    await db.execute(
      `INSERT INTO notifications (user_id, type, message, link)
       SELECT id, $2::"NotificationType", $3, $4 FROM users WHERE role = ANY($1::"Role"[]) AND active ORDER BY id`,
      [roles, n.type, n.message, n.link ?? null],
    );
  }
}
