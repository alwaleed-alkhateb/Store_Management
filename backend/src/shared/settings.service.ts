import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Db } from '../database/pool';

@Injectable()
export class SettingsService {
  constructor(private readonly db: DatabaseService) {}

  /** The single settings row (created on first use). Pass the transaction when called inside one. */
  async get(db: Db = this.db) {
    const row = await db.one('SELECT * FROM settings WHERE id = 1');
    if (row) return row;
    await db.execute("INSERT INTO settings (id, store_name) VALUES (1, 'My Store') ON CONFLICT (id) DO NOTHING");
    return db.one('SELECT * FROM settings WHERE id = 1');
  }

  async update(data: Record<string, unknown>) {
    await this.get();
    return this.db.update('settings', 1, data);
  }
}
