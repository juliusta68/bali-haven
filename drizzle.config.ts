import type { Config } from 'drizzle-kit'

// Drizzle Kit config — generates SQL migrations into server/database/migrations
// Apply them to D1 with:
//   pnpm db:migrate:local   (uses .wrangler/state/v3/d1 — local D1 mirror)
//   pnpm db:migrate:remote   (applies to the real D1 database)
export default {
  schema: './server/database/schema/index.ts',
  out: './server/database/migrations',
  dialect: 'sqlite',
  verbose: true,
  strict: true,
} satisfies Config
