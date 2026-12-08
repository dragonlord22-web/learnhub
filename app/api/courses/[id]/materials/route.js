import { q } from '@/lib/db'
import { json, needUser, courseAccess } from '@/lib/access'

export async function GET(req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { id } = await params
  const acc = await courseAccess(user, id)
  if (!acc) return json({ error: 'Course not found.' }, 404)
  const light = new URL(req.url).searchParams.get('light') === '1'
  const r = await q(
    `select id,name,chars,trimmed,created_at${light ? '' : ',text'} from materials where course_id=$1 order by created_at desc`,
    [id]
  )
  return json({ materials: r.rows })
}
