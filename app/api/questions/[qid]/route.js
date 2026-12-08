import { q } from '@/lib/db'
import { json, needUser, courseAccess, UUID } from '@/lib/access'

async function ownedQuestion(user, qid) {
  if (!UUID.test(String(qid))) return null
  const r = await q('select course_id from questions where id=$1', [qid])
  if (!r.rows[0]) return null
  const acc = await courseAccess(user, r.rows[0].course_id)
  return acc && acc.owner ? r.rows[0] : null
}

export async function PATCH(req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { qid } = await params
  if (!(await ownedQuestion(user, qid))) return json({ error: 'Not allowed.' }, 403)
  const b = await req.json().catch(() => ({}))
  if (b.status !== 'draft' && b.status !== 'published') return json({ error: 'Bad status.' }, 400)
  await q('update questions set status=$1 where id=$2', [b.status, qid])
  return json({ ok: true })
}

export async function DELETE(_req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { qid } = await params
  if (!(await ownedQuestion(user, qid))) return json({ error: 'Not allowed.' }, 403)
  await q('delete from questions where id=$1', [qid])
  return json({ ok: true })
}
