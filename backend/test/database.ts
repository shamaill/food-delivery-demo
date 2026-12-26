import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import pg from 'pg';
import { loadConfig } from '../src/config.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('../db/migrations', import.meta.url));
const SEED_FILE = fileURLToPath(new URL('../../db/seed.sql', import.meta.url));
const ENV_FILE = fileURLToPath(new URL('../../.env', import.meta.url));

export interface TestDatabase {
  pool: pg.Pool;
  migrate: () => Promise<void>;
  seed: () => Promise<void>;
  drop: () => Promise<void>;
}

/** Creates a separate empty database, so tests never touch the local app's data. */
export async function createTestDatabase(): Promise<TestDatabase> {
  if (!process.env.DATABASE_URL) {
    process.loadEnvFile(ENV_FILE);
  }
  const { databaseUrl } = loadConfig(process.env);
  const name = `food_test_${randomUUID().replaceAll('-', '')}`;
  const testUrl = new URL(databaseUrl);
  testUrl.pathname = `/${name}`;

  const admin = new pg.Client({ connectionString: databaseUrl });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(name)}`);
  const pool = new pg.Pool({ connectionString: testUrl.href });

  return {
    pool,
    migrate: async () => {
      await runner({
        databaseUrl: testUrl.href,
        dir: MIGRATIONS_DIR,
        direction: 'up',
        migrationsTable: 'pgmigrations',
        log: () => undefined,
      });
    },
    seed: async () => {
      await pool.query(await readFile(SEED_FILE, 'utf8'));
    },
    drop: async () => {
      await pool.end();
      await admin.query(`DROP DATABASE IF EXISTS ${admin.escapeIdentifier(name)}`);
      await admin.end();
    },
  };
}
