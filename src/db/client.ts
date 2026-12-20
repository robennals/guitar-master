import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

let db: ReturnType<typeof drizzle<typeof schema>> | undefined;

/** The app's database (local Postgres in development, Neon in production). */
export function getDb() {
  db ??= drizzle(new Pool({ connectionString: process.env.DATABASE_URL }), { schema });
  return db;
}

export type Db = ReturnType<typeof getDb>;
