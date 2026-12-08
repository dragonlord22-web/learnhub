import Anthropic from '@anthropic-ai/sdk'

let client = null
export const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5'

export async function ask(prompt, max = 4096) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('AI is not set up yet. Add ANTHROPIC_API_KEY.')
  if (!client) client = new Anthropic()
  const r = await client.messages.create({
    model: MODEL,
    max_tokens: max,
    messages: [{ role: 'user', content: prompt }],
  })
  return r.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('')
}

export function parseJSONArray(t) {
  try {
    const v = JSON.parse(t)
    if (Array.isArray(v)) return v
  } catch {}
  const a = t.indexOf('[')
  const b = t.lastIndexOf(']')
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1))
  throw new Error('The AI reply was not readable. Try again.')
}

export const TYPES = {
  mcq: 'Multiple choice',
  tf: 'True or false',
  fill: 'Fill in the gap',
  short: 'Short answer',
  theory: 'Theory or essay',
  match: 'Matching (German-type, to confirm)',
}

export function validQ(q) {
  if (!q || !TYPES[q.type] || !q.q) return false
  if (q.type === 'mcq')
    return Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4
  if (q.type === 'tf') return typeof q.answer === 'boolean'
  if (q.type === 'fill') return typeof q.answer === 'string' && q.answer && /_{2,}/.test(q.q)
  if (q.type === 'match') return Array.isArray(q.pairs) && q.pairs.length >= 3 && q.pairs.every((p) => p && p.l && p.r)
  return typeof q.answer === 'string' && q.answer.length > 0
}

export function generationPrompt(name, ctx, count, types) {
  return (
    'You write exam practice questions for a university lecturer.\n' +
    'RULES: Use ONLY the material below. Never use outside knowledge. Every question must be answerable from the material. If the material is too short for the requested number, return fewer questions.\n' +
    'Create ' + count + ' questions spread across the material. Use these types, mixed evenly: ' +
    types.map((t) => t + ' (' + TYPES[t] + ')').join(', ') + '.\n' +
    'Return ONLY a JSON array. Each item is an object with:\n' +
    ' type: one of ' + types.join('|') + '\n' +
    ' q: the question text. For fill, put ____ where the gap is.\n' +
    ' options: for mcq, exactly 4 strings\n' +
    ' answer: mcq = index 0 to 3 of the correct option. tf = true or false. fill = the missing word or phrase. short and theory = a model answer in 1 to 6 sentences. match = omit.\n' +
    ' alts: for fill, an array of other accepted answers (may be empty)\n' +
    ' pairs: for match, 3 to 5 objects {"l":"term","r":"definition"}\n' +
    ' explanation: one sentence on why the answer is right, based on the material\n' +
    ' topic: 2 to 4 words naming the topic\n' +
    ' section: the source label from the material, for example "Page 3" or "Slide 4" or "Part 2"\n\n' +
    'MATERIAL (' + name + '):\n' + ctx
  )
}

export function chatPrompt(ctx, history, question) {
  return (
    'You are a study assistant for one university course.\n' +
    'RULES: Answer using ONLY the course material below. If the material does not cover the question, say so in one sentence and suggest asking the lecturer. Use simple words and short sentences. Give step-by-step steps or examples when asked. Name the source part in brackets, for example [Page 3].\n\n' +
    'COURSE MATERIAL:\n' + ctx + '\n\nEARLIER CHAT:\n' + history + '\n\nQUESTION: ' + question
  )
}
