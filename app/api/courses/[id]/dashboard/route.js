import { q } from '@/lib/db'
import { json, needUser, courseAccess } from '@/lib/access'

export async function GET(_req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { id } = await params
  const acc = await courseAccess(user, id)
  if (!acc || !acc.owner) return json({ error: 'Only the course lecturer sees this.' }, 403)

  const students = (
    await q(
      `select u.id, u.name, count(a.id)::int as n, (count(a.id) filter (where a.ok))::int as ok, max(a.created_at) as last
       from enrollments e
       join users u on u.id = e.user_id
       left join attempts a on a.user_id = u.id and a.course_id = e.course_id
       where e.course_id = $1
       group by u.id, u.name
       order by u.name`,
      [id]
    )
  ).rows
  const attempts = (await q('select topic,section,material_id,ok from attempts where course_id=$1', [id])).rows
  const published = (await q(`select count(*)::int as n from questions where course_id=$1 and status='published'`, [id])).rows[0].n
  return json({ students, attempts, published })
}
