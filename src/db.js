import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { PGlite } from '@electric-sql/pglite';

export async function abrirBD(env = process.env) {
  const esquema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
  if (env.DATABASE_URL) {
    const pool = new Pool({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 8000 });
    await pool.query(esquema);
    return {
      query: (sql, params) => pool.query(sql, params),
      close: () => pool.end(),
      async transaction(fn) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn(client);
          await client.query('COMMIT');
          return result;
        } catch (e) {
          await client.query('ROLLBACK');
          throw e;
        } finally {
          client.release();
        }
      }
    };
  }
  const base = new PGlite(env.PGLITE_DIR || './data/postgres');
  await base.exec(esquema);
  return { query: (sql, params) => base.query(sql, params), transaction: fn => base.transaction(fn), close: () => base.close() };
}
