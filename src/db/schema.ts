import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { randomUUID } from 'crypto';

// Table and column names are exactly what Prisma created ("Setting", "createdAt", ...), so the
// data copied from Prisma Postgres needs no renames. Prisma filled `id` (cuid) and `updatedAt`
// in the client, not in the database, so Drizzle does the same with $defaultFn / $onUpdate.
// timestamp(3) without time zone is Prisma's DateTime.

const ts = (name: string) => timestamp(name, { precision: 3, mode: 'date' });

// Admin-edited JSON config, one row per key: "markets", "fixtures", "landscapeFixtures".
export const setting = pgTable('Setting', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: ts('updatedAt')
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
});

// Quote requests from the calculator and the designer.
export const lead = pgTable('Lead', {
  // Older rows have Prisma cuids; new rows get UUIDs. Both are plain text ids.
  id: text('id')
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  createdAt: ts('createdAt').notNull().defaultNow(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  message: text('message'),
  roomName: text('roomName'),
  source: text('source'), // 'calculator' | 'designer'
  data: jsonb('data'), // spec snapshot
});

// Projects published to a read-only share link (/r/[code]).
export const sharedProject = pgTable('SharedProject', {
  code: text('code').primaryKey(),
  editKey: text('editKey').notNull(),
  createdAt: ts('createdAt').notNull().defaultNow(),
  updatedAt: ts('updatedAt')
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
  name: text('name').notNull(),
  client: text('client'),
  data: jsonb('data').notNull(), // { rooms, currency, totals }
});
