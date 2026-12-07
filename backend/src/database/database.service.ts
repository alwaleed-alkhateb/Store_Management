import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { env } from '../config/env';
import { Db, poolConfig } from './pool';

/** The PostgreSQL connection pool. Inject it to run queries; use transaction() when several writes must go together. */
@Injectable()
export class DatabaseService extends Db implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const pool = new Pool({ ...poolConfig(env.databaseUrl), max: 10 });
    super(pool);
    this.pool = pool;
    // An idle connection that drops must not crash the server
    pool.on('error', (e) => new Logger('Database').error(e.message));
  }

  async onModuleInit() {
    await this.pool.query('SELECT 1');
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  /** BEGIN ... COMMIT around `work`; any thrown error rolls everything back. Use only `tx` inside. */
  async transaction<T>(work: (tx: Db) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    let broken = false;
    try {
      await client.query('BEGIN');
      const result = await work(new Db(client));
      await client.query('COMMIT');
      return result;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => (broken = true));
      throw e;
    } finally {
      client.release(broken);
    }
  }
}
