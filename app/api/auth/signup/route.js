import { q } from '@/lib/db'
import { hashPassword, createSession } from '@/lib/auth'
import { json } from '@/lib/access'

export async function POST(req) {
  if (!process.env.SESSION_SECRET) return json({ error: 'Server is missing SESSION_SECRET.' }, 500)
  const b = await req.json().catch(() => ({}))
  const email = String(b.email || '').trim().toLowerCase()
  const name = String(b.name || '').trim().slice(0, 80)
  const password = String(b.password || '')
  const role = b.role === 'lecturer' ? 'lecturer' : 'student'

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Enter a valid email.' }, 400)
  if (!name) return json({ error: 'Enter your name.' }, 400)
  if (password.length < 8) return json({ error: 'Use a password of 8 or more characters.' }, 400)
  if (role === 'lecturer' && process.env.LECTURER_CODE && b.lecturerCode !== process.env.LECTURER_CODE)
    return json({ error: 'The lecturer code is wrong.' }, 403)

  try {
    const r = await q('insert into users (email,password_hash,name,role) values ($1,$2,$3,$4) returning id', [
      email,
      await hashPassword(password),
      name,
      role,
    ])
    await createSession(r.rows[0].id)
    return json({ ok: true })
  } catch (e) {
    if (e.code === '23505') return json({ error: 'That email already has an account.' }, 409)
    return json({ error: 'Could not create the account.' }, 500)
  }
}
