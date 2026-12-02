/**
 * Server-side Drizzle client factory.
 * Uses the D1 binding injected by Nitro from Cloudflare Workers.
 *
 * Usage in server routes / tasks:
 *   import { useDb } from '#server/database/client'
 *   const db = useDb(event)
 *   const rows = await db.select().from(villas).all()
 */
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './schema'

export type Database = ReturnType<typeof createDb>

export function createDb(d1: D1Database) {
  return drizzle(d1, { schema })
}

/**
 * Convenience: pull the D1 binding from the Nitro event context
 * and wrap it in a Drizzle client. Auto-cached on `event.context`.
 */
export function useDb(event: H3Event): Database {
  const cf = event.context.cloudflare
  const d1 = cf?.env?.DB as D1Database | undefined
  if (!d1) {
    throw new Error(
      'D1 binding `DB` is not available. In dev run `pnpm preview` (= wrangler dev); ' +
        'in tests/seed use the local D1 harness.',
    )
  }
  if (!event.context._db) {
    event.context._db = createDb(d1)
  }
  return event.context._db as Database
}

export { schema }
