/**
 * Sprint 0 spike — apply a generated Drizzle migration to a local libSQL file,
 * run typed inserts and verify the one-active-workspace constraint.
 *
 * Run with: pnpm exec tsx spikes/libsql-drizzle/run.ts
 * The remote Worker path uses createClient from '@libsql/client/web' with the
 * same Drizzle schema; only the connection config changes.
 */

import { readFileSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/libsql';
import { clients, users, workspaces } from './schema';

const databaseFile = 'file:spikes/libsql-drizzle/spike.db';
const sql = readFileSync(
  new URL('./migrations/0000_perpetual_rumiko_fujikawa.sql', import.meta.url),
  'utf8',
);

const client = createClient({ url: databaseFile });
for (const statement of sql.split('--> statement-breakpoint')) {
  const trimmed = statement.trim();
  if (trimmed) await client.execute(trimmed);
}

const db = drizzle({ client });
const now = Date.now();
await db.insert(users).values({
  id: 'usr_1',
  googleSub: 'google-sub-1',
  email: 'owner@example.com',
  trialStartedAt: now,
  trialEndsAt: now + 14 * 24 * 60 * 60 * 1000,
  createdAt: now,
});
await db.insert(workspaces).values({
  id: 'ws_1',
  name: 'Solo workspace',
  ownerUserId: 'usr_1',
  createdAt: now,
});
await db.insert(clients).values({
  id: 'cl_1',
  workspaceId: 'ws_1',
  name: 'Example client',
  createdAt: now,
});

const rows = await db
  .select({ name: clients.name, workspace: workspaces.name })
  .from(clients)
  .innerJoin(workspaces, eq(clients.workspaceId, workspaces.id))
  .all();
console.log('typed join:', JSON.stringify(rows));

let duplicateRejected = false;
try {
  await client.execute(
    "INSERT INTO workspaces (id, name, owner_user_id, base_currency, created_at) VALUES ('ws_2', 'Second', 'usr_1', 'USD', " +
      now +
      ')',
  );
} catch {
  duplicateRejected = true;
}
console.log('one active workspace enforced:', duplicateRejected);

if (rows.length !== 1 || rows[0]?.workspace !== 'Solo workspace' || !duplicateRejected) {
  throw new Error('Sprint 0 libSQL/Drizzle spike failed');
}
