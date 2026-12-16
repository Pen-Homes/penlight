import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// One pool per server process (a long-running Node server on the VPS). Without DATABASE_URL the
// app still runs on the built-in defaults: every query fails fast and the routes fall back.
const globalForDb = globalThis as unknown as { conn?: postgres.Sql };

const client =
  globalForDb.conn ??
  postgres(process.env.DATABASE_URL ?? '', { max: 5, connect_timeout: 5, idle_timeout: 60 });
if (process.env.NODE_ENV !== 'production') globalForDb.conn = client;

export const db = drizzle(client, { schema });
export { schema };
