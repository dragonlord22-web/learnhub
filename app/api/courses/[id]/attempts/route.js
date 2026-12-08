import { q } from '@/lib/db'
import { json, needUser, courseAccess, UUID } from '@/lib/access'

// A user reads only their own attempts. Lecturers read class results through the dashboard route.
export async function GET(_req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { id } = await params
  const acc = await courseAccess(user, id)
  if (!acc) return json({ error: 'Course not found.' }, 404)
  const r = await q('select topic,section,material_id,ok from attempts where course_id=$1 and user_id=$2', [id, user.id])
  return json({ attempts: r.rows })
}

export async function POST(req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { id } = await params
  const acc = await courseAccess(user, id)
  if (!acc || !acc.enrolled) return json({ error: 'Join the course to save scores.' }, 403)
  const b = await req.json().catch(() => ({}))
  const list = (Array.isArray(b.results) ? b.results : []).slice(0, 50)
  for (const r of list) {
    const qid = UUID.test(String(r.question_id)) ? r.question_id : null
    const mid = UUID.test(String(r.material_id)) ? r.material_id : null
    await q(
      `insert into attempts (user_id,course_id,question_id,material_id,topic,section,ok)
       values ($1,$2,(select id from questions where id=$3 and course_id=$2),$4,$5,$6,$7)`,
      [user.id, id, qid, mid, String(r.topic || 'General').slice(0, 60), String(r.section || '').slice(0, 40), !!r.ok]
    )
  }
  return json({ saved: list.length })
}
