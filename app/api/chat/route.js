import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { retrieve } from '@/lib/text'
import { ask, chatPrompt } from '@/lib/ai'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req) {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const message = String(body.message || '').slice(0, 2000)
  if (!body.courseId || !message) return NextResponse.json({ error: 'Missing question.' }, { status: 400 })

  // Row-level security returns only materials this user may read.
  const { data: mats } = await sb.from('materials').select('name,text').eq('course_id', body.courseId)
  if (!mats || !mats.length) return NextResponse.json({ error: 'No course material found.' }, { status: 404 })

  const history = (Array.isArray(body.history) ? body.history : [])
    .slice(-6)
    .map((m) => (m.role === 'user' ? 'Student: ' : 'Assistant: ') + String(m.text || '').slice(0, 1500))
    .join('\n')

  try {
    const text = await ask(chatPrompt(retrieve(mats, message, 6), history, message), 1500)
    return NextResponse.json({ text })
  } catch (e) {
    return NextResponse.json({ error: 'The AI request failed. Try again.' }, { status: 502 })
  }
}
