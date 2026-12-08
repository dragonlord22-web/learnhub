import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const soft = process.argv.includes('--soft')

if (!process.env.DATABASE_URL) {
  if (soft) {
    console.log('DATABASE_URL is not set. Skipping the database step.')
    process.exit(0)
  }
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}

const dir = path.dirname(fileURLToPath(import.meta.url))
const sql = fs.readFileSync(path.join(dir, '..', 'db', 'schema.sql'), 'utf8')

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
})

try {
  await client.connect()
  await client.query(sql)
  console.log('Database ready.')
} catch (e) {
  console.error('Migration failed:', e.message)
  process.exit(1)
} finally {
  await client.end()
}
