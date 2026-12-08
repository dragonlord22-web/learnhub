import { q } from '@/lib/db'
import { json, needUser, courseAccess } from '@/lib/access'

export async function POST(_req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { id } = await params
  const acc = await courseAccess(user, id)
  if (!acc || !acc.owner) return json({ error: 'Only the course lecturer can publish.' }, 403)
  const r = await q(`update questions set status='published' where course_id=$1 and status='draft'`, [id])
  return json({ published: r.rowCount })
}
