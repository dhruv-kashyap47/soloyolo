import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'turso',
  schema: './spikes/libsql-drizzle/schema.ts',
  out: './spikes/libsql-drizzle/migrations',
  dbCredentials: {
    // The generated SQL is environment-independent. A remote libsql:// URL and
    // auth token are supplied by CI in Sprint 1, never stored here.
    url: ':memory:',
  },
});
