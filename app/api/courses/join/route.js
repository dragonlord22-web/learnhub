import { q } from '@/lib/db'
import { json, needUser } from '@/lib/access'

export async function POST(req) {
  const { user, res } = await needUser()
  if (res) return res
  if (user.role !== 'student') return json({ error: 'Only students join courses.' }, 403)
  const b = await req.json().catch(() => ({}))
  const code = String(b.code || '').toUpperCase().replace(/\s+/g, '')
  const c = (await q('select id from courses where code=$1', [code])).rows[0]
  if (!c) return json({ error: 'No course with that code.' }, 404)
  await q('insert into enrollments (course_id,user_id) values ($1,$2) on conflict do nothing', [c.id, user.id])
  return json({ id: c.id })
}
