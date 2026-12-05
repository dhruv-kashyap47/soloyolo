/**
 * Sprint 0 spike — minimal Drizzle schema to prove migrations and typed queries
 * work from a Worker-compatible libSQL client. Sprint 1 replaces this with the
 * full 22-table schema drafted in docs/pro/sprint-0/schema-draft.md.
 */

import { sql } from 'drizzle-orm';
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  googleSub: text('google_sub').notNull().unique(),
  email: text('email').notNull(),
  trialStartedAt: integer('trial_started_at'),
  trialEndsAt: integer('trial_ends_at'),
  createdAt: integer('created_at').notNull(),
});

export const workspaces = sqliteTable(
  'workspaces',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    ownerUserId: text('owner_user_id')
      .notNull()
      .references(() => users.id),
    baseCurrency: text('base_currency').notNull().default('USD'),
    createdAt: integer('created_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (table) => [
    uniqueIndex('workspaces_owner_active_unique')
      .on(table.ownerUserId)
      .where(sql`deleted_at IS NULL`),
  ],
);

export const clients = sqliteTable('clients', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => workspaces.id),
  name: text('name').notNull(),
  createdAt: integer('created_at').notNull(),
});
