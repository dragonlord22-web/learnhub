import { q } from '@/lib/db'
import { json, needUser, courseAccess, UUID } from '@/lib/access'
import { pickContext } from '@/lib/text'
import { ask, parseJSONArray, validQ, generationPrompt, TYPES } from '@/lib/ai'

export const runtime = 'nodejs'
export const maxDuration = 120

export async function POST(req) {
  const { user, res } = await needUser()
  if (res) return res

  const body = await req.json().catch(() => ({}))
  const count = Math.min(Math.max(parseInt(body.count, 10) || 10, 1), 20)
  const types = (Array.isArray(body.types) ? body.types : []).filter((t) => TYPES[t])
  if (!UUID.test(String(body.materialId)) || !types.length) return json({ error: 'Pick a material and at least one type.' }, 400)

  const mat = (await q('select id,name,text,course_id from materials where id=$1', [body.materialId])).rows[0]
  if (!mat) return json({ error: 'Material not found.' }, 404)
  const acc = await courseAccess(user, mat.course_id)
  if (!acc || !acc.owner) return json({ error: 'Only the course lecturer can generate questions.' }, 403)

  let list
  try {
    list = parseJSONArray(await ask(generationPrompt(mat.name, pickContext([mat], 28000), count, types), 8000))
  } catch (e) {
    return json({ error: e.message || 'The AI request failed.' }, 502)
  }
  list = list.filter(validQ)
  if (!list.length) return json({ error: 'No valid questions came back. Try again.' }, 502)

  for (const x of list) {
    const payload = { q: String(x.q), explanation: String(x.explanation || '') }
    if (x.type === 'mcq') {
      payload.options = x.options.map(String)
      payload.answer = x.answer
    } else if (x.type === 'fill') {
      payload.answer = String(x.answer)
      payload.alts = Array.isArray(x.alts) ? x.alts.map(String) : []
    } else if (x.type === 'match') {
      payload.pairs = x.pairs.map((p) => ({ l: String(p.l), r: String(p.r) }))
    } else payload.answer = x.answer
    await q(
      `insert into questions (course_id,material_id,type,topic,section,status,payload) values ($1,$2,$3,$4,$5,'draft',$6)`,
      [mat.course_id, mat.id, x.type, String(x.topic || 'General').slice(0, 60), String(x.section || '').slice(0, 40), JSON.stringify(payload)]
    )
  }
  return json({ added: list.length })
}
