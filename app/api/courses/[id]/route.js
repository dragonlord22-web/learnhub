import { json, needUser, courseAccess } from '@/lib/access'

export async function GET(_req, { params }) {
  const { user, res } = await needUser()
  if (res) return res
  const { id } = await params
  const acc = await courseAccess(user, id)
  if (!acc) return json({ error: 'Course not found.' }, 404)
  return json({ course: { id: acc.course.id, title: acc.course.title, code: acc.course.code }, owner: acc.owner })
}
