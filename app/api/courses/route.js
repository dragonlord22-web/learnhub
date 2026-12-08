import { q } from '@/lib/db'
import { json, needUser } from '@/lib/access'

export async function GET() {
  const { user, res } = await needUser()
  if (res) return res
  const lect = user.role === 'lecturer'
  const courses = (
    await q(
      lect
        ? `select c.id,c.title,c.code,
             (select count(*) from enrollments e where e.course_id=c.id)::int as students,
             (select count(*) from materials m where m.course_id=c.id)::int as materials
           from courses c where c.lecturer_id=$1 order by c.created_at desc`
        : `select c.id,c.title,c.code,
             (select count(*) from materials m where m.course_id=c.id)::int as materials
           from courses c join enrollments e on e.course_id=c.id
           where e.user_id=$1 order by c.created_at desc`,
      [user.id]
    )
  ).rows
  let published = 0
  let answered = 0
  let correct = 0
  if (lect) {
    published = (
      await q(
        `select count(*)::int as n from questions qu join courses c on c.id=qu.course_id
         where c.lecturer_id=$1 and qu.status='published'`,
        [user.id]
      )
    ).rows[0].n
  } else {
    const a = (await q(`select count(*)::int as n, count(*) filter (where ok)::int as ok from attempts where user_id=$1`, [user.id])).rows[0]
    answered = a.n
    correct = a.ok
  }
  return json({ courses, published, answered, correct })
}

export async function POST(req) {
  const { user, res } = await needUser()
  if (res) return res
  if (user.role !== 'lecturer') return json({ error: 'Only lecturers create courses.' }, 403)
  const b = await req.json().catch(() => ({}))
  const title = String(b.title || '').trim().slice(0, 120)
  const code = String(b.code || '').toUpperCase().replace(/\s+/g, '').slice(0, 20)
  if (!title || !code) return json({ error: 'Add a title and a code.' }, 400)
  try {
    const r = await q('insert into courses (title,code,lecturer_id) values ($1,$2,$3) returning id', [title, code, user.id])
    return json({ id: r.rows[0].id })
  } catch (e) {
    if (e.code === '23505') return json({ error: 'That code is taken.' }, 409)
    return json({ error: 'Could not create the course.' }, 500)
  }
}
