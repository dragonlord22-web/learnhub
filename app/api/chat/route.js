import { q } from '@/lib/db'
import { json, needUser, courseAccess } from '@/lib/access'
import { retrieve } from '@/lib/text'
import { ask, chatPrompt } from '@/lib/ai'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req) {
  const { user, res } = await needUser()
  if (res) return res

  const body = await req.json().catch(() => ({}))
  const message = String(body.message || '').slice(0, 2000)
  if (!body.courseId || !message) return json({ error: 'Missing question.' }, 400)

  const acc = await courseAccess(user, String(body.courseId))
  if (!acc) return json({ error: 'Course not found.' }, 404)
  const mats = (await q('select name,text from materials where course_id=$1', [acc.course.id])).rows
  if (!mats.length) return json({ error: 'No course material found.' }, 404)

  const history = (Array.isArray(body.history) ? body.history : [])
    .slice(-6)
    .map((m) => (m.role === 'user' ? 'Student: ' : 'Assistant: ') + String(m.text || '').slice(0, 1500))
    .join('\n')

  try {
    const text = await ask(chatPrompt(retrieve(mats, message, 6), history, message), 1500)
    return json({ text })
  } catch (e) {
    const msg = String(e && e.message).startsWith('AI is not set up') ? e.message : 'The AI request failed. Try again.'
    return json({ error: msg }, 502)
  }
}
