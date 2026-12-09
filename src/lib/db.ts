import postgres from 'postgres';

/**
 * One pooled Postgres client per server process.
 *
 * `prepare: false` is required when talking to Supabase through the
 * transaction pooler (port 6543), which does not support prepared
 * statements. Next dev-mode hot reloads would otherwise open a new pool
 * on every edit, so the client is cached on globalThis.
 */

declare global {
  // eslint-disable-next-line no-var
  var __competeSql: postgres.Sql | undefined;
}

function create(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL is not set. Copy .env.example to .env and paste your ' +
        'Supabase connection string into it.',
    );
  }
  return postgres(url, {
    prepare: false,
    // 20, not 8 (8 Dec 2026). On Supabase's transaction pooler (6543), a
    // query that has to WAIT for a free connection in this pool can hang
    // for good: reproduced with 12 queries at once against max 8 (and 6
    // against max 2), never with the queue empty. The edit page runs ~10
    // at once since the series lookups (036) and hung. A pool larger than
    // any page's burst means nothing queues. The pooler is built for many
    // client connections; they open only when needed.
    max: Number(process.env.DB_POOL_MAX || 20),
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  });
}

export const sql: postgres.Sql =
  globalThis.__competeSql ?? (globalThis.__competeSql = create());
