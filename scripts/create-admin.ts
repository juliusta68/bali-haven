/**
 * Create the first admin user — run locally or against remote D1.
 *
 * Usage (local dev):
 *   pnpm tsx scripts/create-admin.ts --email=admin@bali-haven.id --name="Admin" --password=secret123
 *
 * Usage (remote — set D1 via wrangler):
 *   pnpm wrangler d1 execute bali-haven-db --remote --command="..."
 *   (or run this script with a remote D1 binding via a temporary Worker)
 *
 * The script reads the local D1 sqlite file at .wrangler/state/v3/d1/
 * and inserts the admin with a bcrypt-hashed password.
 */
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import Database from 'better-sqlite3'
import { resolve } from 'node:path'
import { readdirSync } from 'node:fs'

// Parse CLI args — supports both --key value and --key=value
const args = process.argv.slice(2).reduce<Record<string, string>>((acc, arg, i, arr) => {
  if (arg.startsWith('--')) {
    const eq = arg.indexOf('=')
    if (eq > 0) {
      // --key=value format
      const key = arg.slice(2, eq)
      acc[key] = arg.slice(eq + 1)
    } else {
      // --key value format
      const key = arg.slice(2)
      const val = arr[i + 1]
      if (val && !val.startsWith('--')) acc[key] = val
    }
  }
  return acc
}, {})

const email = args.email
const name = args.name || 'Admin'
const password = args.password

if (!email || !password) {
  console.error('Usage: pnpm tsx scripts/create-admin.ts --email=admin@bali-haven.id --name="Admin" --password=secret123')
  process.exit(1)
}

if (password.length < 8) {
  console.error('Password must be at least 8 characters')
  process.exit(1)
}

// Find local D1 sqlite file
function findD1File(): string {
  const stateDir = resolve(process.cwd(), '.wrangler/state/v3/d1')
  let files: string[] = []
  try {
    for (const dir of readdirSync(stateDir, { withFileTypes: true })) {
      if (dir.isDirectory()) {
        const sub = resolve(stateDir, dir.name)
        files = files.concat(readdirSync(sub).map((f) => resolve(sub, f)))
      }
    }
  } catch {
    /* noop */
  }
  const sqlite = files.find((f) => f.endsWith('.sqlite'))
  if (!sqlite) {
    console.error('No local D1 .sqlite file found. Run `pnpm db:migrate:local` first.')
    process.exit(1)
  }
  return sqlite
}

const sqlitePath = findD1File()
console.log(`[create-admin] Using D1: ${sqlitePath}`)

const db = new Database(sqlitePath, { fileMustExist: true })

// Check if admin already exists
const existing = db.prepare('SELECT id, email FROM admin_users WHERE email = ? AND deleted_at IS NULL').get(email) as any
if (existing) {
  console.log(`[create-admin] Admin already exists: ${existing.email}`)
  console.log('[create-admin] Updating password...')
  const hash = bcrypt.hashSync(password, 10)
  db.prepare('UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?')
    .run(hash, Date.now(), existing.id)
  console.log('[create-admin] ✅ Password updated')
  db.close()
  process.exit(0)
}

// Insert new admin
const id = nanoid(10)
const hash = bcrypt.hashSync(password, 10)
const now = Date.now()

db.prepare(`
  INSERT INTO admin_users (id, email, name, role, password_hash, active, created_at, updated_at)
  VALUES (?, ?, ?, 'admin', ?, 1, ?, ?)
`).run(id, email, name, hash, now, now)

console.log('[create-admin] ✅ Admin user created:')
console.log(`  id:       ${id}`)
console.log(`  email:    ${email}`)
console.log(`  name:     ${name}`)
console.log(`  role:     admin`)
console.log('')
console.log('[create-admin] You can now log in at /admin/login')

db.close()
