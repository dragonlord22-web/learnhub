import { q } from '@/lib/db'
import { json, needUser, courseAccess } from '@/lib/access'
import { extractFromFile } from '@/lib/extract'

export const runtime = 'nodejs'
export const maxDuration = 60

const MAX_BYTES = 20 * 1024 * 1024
const MAX_CHARS = 120000

export async function POST(req) {
  const { user, res } = await needUser()
  if (res) return res

  const fd = await req.formData()
  const file = fd.get('file')
  const courseId = fd.get('courseId')
  if (!file || typeof file === 'string' || !courseId) return json({ error: 'Missing file or course.' }, 400)

  const acc = await courseAccess(user, String(courseId))
  if (!acc || !acc.owner) return json({ error: 'Only the course lecturer can upload.' }, 403)
  if (file.size > MAX_BYTES) return json({ error: 'File is larger than 20 MB.' }, 413)

  let text
  try {
    text = (await extractFromFile(file.name, Buffer.from(await file.arrayBuffer()))).trim()
  } catch (e) {
    return json({ error: e.message || 'Could not read the file.' }, 400)
  }
  const plain = text.replace(/\[\[(Page|Slide) \d+\]\]/g, '').trim()
  if (plain.length < 200) return json({ error: 'Not enough text found. Scanned files need OCR, which is not built yet.' }, 400)

  const trimmed = text.length > MAX_CHARS
  if (trimmed) text = text.slice(0, MAX_CHARS)
  // Postgres text cannot hold null bytes.
  text = text.replace(/\u0000/g, '')

  const r = await q('insert into materials (course_id,name,text,chars,trimmed) values ($1,$2,$3,$4,$5) returning id', [
    courseId,
    String(file.name).slice(0, 200),
    text,
    plain.length,
    trimmed,
  ])
  return json({ id: r.rows[0].id, trimmed })
}
