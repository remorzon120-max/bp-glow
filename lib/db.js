// Database adapter: real Postgres (DATABASE_URL) in production,
// embedded Postgres (PGlite) on disk for local development and tests.
// Exposes q(sql, params) -> rows and tx(fn) for atomic transactions.
import { SCHEMA } from './schema.js';

const g = globalThis;

async function init() {
  let adapter;
  if (process.env.DATABASE_URL) {
    const pg = (await import('pg')).default;
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 10,
    });
    adapter = {
      q: async (s, p) => (await pool.query(s, p)).rows,
      tx: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query('BEGIN');
          const out = await fn({ q: async (s, p) => (await c.query(s, p)).rows });
          await c.query('COMMIT');
          return out;
        } catch (e) {
          await c.query('ROLLBACK').catch(() => {});
          throw e;
        } finally {
          c.release();
        }
      },
      exec: (s) => pool.query(s),
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = process.env.PGLITE_DIR || './.data/pglite';
    (await import('node:fs')).mkdirSync(dir, { recursive: true });
    const db = new PGlite(dir);
    await db.waitReady;
    adapter = {
      q: async (s, p) => (await db.query(s, p)).rows,
      tx: (fn) => db.transaction((t) => fn({ q: async (s, p) => (await t.query(s, p)).rows })),
      exec: (s) => db.exec(s),
    };
  }
  await adapter.exec(SCHEMA);
  return adapter;
}

function getDb() {
  if (!g.__bpdb) g.__bpdb = init().catch((e) => { g.__bpdb = null; throw e; });
  return g.__bpdb;
}

export const q = async (sql, params = []) => (await getDb()).q(sql, params);
export const tx = async (fn) => (await getDb()).tx(fn);
