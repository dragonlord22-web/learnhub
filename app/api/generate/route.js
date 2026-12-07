import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { pickContext } from '@/lib/text'
import { ask, parseJSONArray, validQ, generationPrompt, TYPES } from '@/lib/ai'

export const runtime = 'nodejs'
export const maxDuration = 120

export async function POST(req) {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const count = Math.min(Math.max(parseInt(body.count, 10) || 10, 1), 20)
  const types = (Array.isArray(body.types) ? body.types : []).filter((t) => TYPES[t])
  if (!body.materialId || !types.length) return NextResponse.json({ error: 'Pick a material and at least one type.' }, { status: 400 })

  const { data: mat } = await sb.from('materials').select('id,name,text,course_id').eq('id', body.materialId).maybeSingle()
  if (!mat) return NextResponse.json({ error: 'Material not found.' }, { status: 404 })
  const { data: course } = await sb.from('courses').select('id').eq('id', mat.course_id).eq('lecturer_id', user.id).maybeSingle()
  if (!course) return NextResponse.json({ error: 'Only the course lecturer can generate questions.' }, { status: 403 })

  let list
  try {
    list = parseJSONArray(await ask(generationPrompt(mat.name, pickContext([mat], 28000), count, types), 8000))
  } catch (e) {
    return NextResponse.json({ error: e.message || 'The AI request failed.' }, { status: 502 })
  }
  list = list.filter(validQ)
  if (!list.length) return NextResponse.json({ error: 'No valid questions came back. Try again.' }, { status: 502 })

  const rows = list.map((q) => {
    const payload = { q: String(q.q), explanation: String(q.explanation || '') }
    if (q.type === 'mcq') {
      payload.options = q.options.map(String)
      payload.answer = q.answer
    } else if (q.type === 'fill') {
      payload.answer = String(q.answer)
      payload.alts = Array.isArray(q.alts) ? q.alts.map(String) : []
    } else if (q.type === 'match') {
      payload.pairs = q.pairs.map((p) => ({ l: String(p.l), r: String(p.r) }))
    } else payload.answer = q.answer
    return {
      course_id: mat.course_id,
      material_id: mat.id,
      type: q.type,
      topic: String(q.topic || 'General').slice(0, 60),
      section: String(q.section || '').slice(0, 40),
      status: 'draft',
      payload,
    }
  })
  const { error } = await sb.from('questions').insert(rows)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ added: rows.length })
}
