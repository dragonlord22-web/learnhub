import { q } from '@/lib/db'
import { checkPassword, createSession } from '@/lib/auth'
import { json } from '@/lib/access'

export async function POST(req) {
  if (!process.env.SESSION_SECRET) return json({ error: 'Server is missing SESSION_SECRET.' }, 500)
  const b = await req.json().catch(() => ({}))
  const email = String(b.email || '').trim().toLowerCase()
  const r = await q('select id,password_hash from users where email=$1', [email])
  const u = r.rows[0]
  // Same message for unknown email and wrong password.
  if (!u || !(await checkPassword(String(b.password || ''), u.password_hash))) return json({ error: 'Email or password is wrong.' }, 401)
  await createSession(u.id)
  return json({ ok: true })
}
