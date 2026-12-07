// Applies database/migrations/*.sql in name order, each once, each in its own transaction. Run: npm run db:migrate
import 'dotenv/config';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Client } from 'pg';
import { poolConfig } from '../src/database/pool';

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  const client = new Client(poolConfig(process.env.DATABASE_URL));
  await client.connect();
  try {
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');

    // A database that was set up with Prisma Migrate keeps its history: those migrations are not run again
    if ((await client.query("SELECT to_regclass('_prisma_migrations') AS t")).rows[0].t) {
      await client.query(`INSERT INTO schema_migrations (name, applied_at)
        SELECT migration_name, finished_at FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
        ON CONFLICT (name) DO NOTHING`);
    }

    const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
    const dir = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
    let applied = 0;
    for (const file of files) {
      const name = file.replace(/\.sql$/, '');
      if (done.has(name)) continue;
      await client.query('BEGIN');
      try {
        await client.query(fs.readFileSync(path.join(dir, file), 'utf8'));
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${name} failed: ${(e as Error).message}`);
      }
      console.log(`Applied ${name}`);
      applied++;
    }
    console.log(applied ? 'Database is up to date.' : 'Nothing to apply, database is up to date.');
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
