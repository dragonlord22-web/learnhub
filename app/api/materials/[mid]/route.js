import { q } from '@/lib/db'
import { json, needUser, courseAccess, UUID } from '@/lib/access'

export async function DELETE(_req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { mid } = await params
  if (!UUID.test(String(mid))) return json({ error: 'Not found.' }, 404)
  const r = await q('select course_id from materials where id=$1', [mid])
  if (!r.rows[0]) return json({ error: 'Not found.' }, 404)
  const acc = await courseAccess(user, r.rows[0].course_id)
  if (!acc || !acc.owner) return json({ error: 'Not allowed.' }, 403)
  await q('delete from materials where id=$1', [mid])
  return json({ ok: true })
}
