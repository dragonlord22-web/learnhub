import { q } from '@/lib/db'
import { json, needUser, courseAccess } from '@/lib/access'

// Lecturers see every question. Students see only published ones.
export async function GET(_req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { id } = await params
  const acc = await courseAccess(user, id)
  if (!acc) return json({ error: 'Course not found.' }, 404)
  const r = await q(
    `select id,type,topic,section,status,material_id,payload from questions
     where course_id=$1 ${acc.owner ? '' : "and status='published'"} order by created_at desc`,
    [id]
  )
  return json({ questions: r.rows })
}
