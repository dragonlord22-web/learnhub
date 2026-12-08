import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { q } from '@/lib/db'

const secret = () => new TextEncoder().encode(process.env.SESSION_SECRET || '')
const DAYS = 14

export const hashPassword = (p) => bcrypt.hash(p, 10)
export const checkPassword = (p, h) => bcrypt.compare(p, h)

export async function createSession(userId) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setExpirationTime(DAYS + 'd')
    .sign(secret())
  const store = await cookies()
  store.set('session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DAYS * 86400,
  })
}

export async function clearSession() {
  const store = await cookies()
  store.delete('session')
}

// Role and name always come from the database, never from the token.
export async function currentUser() {
  if (!process.env.SESSION_SECRET) return null
  const store = await cookies()
  const token = store.get('session')?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret())
    const r = await q('select id,name,email,role from users where id=$1', [payload.sub])
    return r.rows[0] || null
  } catch {
    return null
  }
}
