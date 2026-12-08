import pg from 'pg'

const g = globalThis

export const pool =
  g._learnhubPool ||
  (g._learnhubPool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    max: 8,
  }))

export const q = (text, params) => pool.query(text, params)
