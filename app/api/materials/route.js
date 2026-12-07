import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractFromFile } from '@/lib/extract'

export const runtime = 'nodejs'
export const maxDuration = 60

const MAX_BYTES = 20 * 1024 * 1024
const MAX_CHARS = 120000

export async function POST(req) {
  const sb = await createClient()
  const {
    data: { user },
  } = await sb.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })

  const fd = await req.formData()
  const file = fd.get('file')
  const courseId = fd.get('courseId')
  if (!file || typeof file === 'string' || !courseId) return NextResponse.json({ error: 'Missing file or course.' }, { status: 400 })

  const { data: course } = await sb.from('courses').select('id').eq('id', courseId).eq('lecturer_id', user.id).maybeSingle()
  if (!course) return NextResponse.json({ error: 'Only the course lecturer can upload.' }, { status: 403 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'File is larger than 20 MB.' }, { status: 413 })

  let text
  try {
    text = (await extractFromFile(file.name, Buffer.from(await file.arrayBuffer()))).trim()
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Could not read the file.' }, { status: 400 })
  }
  const plain = text.replace(/\[\[(Page|Slide) \d+\]\]/g, '').trim()
  if (plain.length < 200)
    return NextResponse.json({ error: 'Not enough text found. Scanned files need OCR, which is not built yet.' }, { status: 400 })

  const trimmed = text.length > MAX_CHARS
  if (trimmed) text = text.slice(0, MAX_CHARS)

  const { data, error } = await sb
    .from('materials')
    .insert({ course_id: courseId, name: file.name, text, chars: plain.length, trimmed })
    .select('id')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ id: data.id, trimmed })
}
