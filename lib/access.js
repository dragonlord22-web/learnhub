import { NextResponse } from 'next/server'
import { q } from '@/lib/db'
import { currentUser } from '@/lib/auth'

export const json = (data, status = 200) => NextResponse.json(data, { status })
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Returns { user } or { res } where res is the error response to send back.
export async function needUser() {
  const user = await currentUser()
  if (!user) return { res: json({ error: 'Sign in first.' }, 401) }
  return { user }
}

// The course, plus whether this user owns it or is enrolled. null means no access.
export async function courseAccess(user, courseId) {
  if (!UUID.test(String(courseId))) return null
  const r = await q('select id,title,code,lecturer_id from courses where id=$1', [courseId])
  const course = r.rows[0]
  if (!course) return null
  const owner = course.lecturer_id === user.id
  let enrolled = false
  if (!owner) {
    enrolled = (await q('select 1 from enrollments where course_id=$1 and user_id=$2', [courseId, user.id])).rowCount > 0
    if (!enrolled) return null
  }
  return { course, owner, enrolled }
}
