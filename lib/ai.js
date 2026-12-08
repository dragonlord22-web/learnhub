import Anthropic from '@anthropic-ai/sdk'

// Pick the AI provider with AI_PROVIDER, or the first key that is set.
// Free for testing: gemini, groq, openrouter. Production: anthropic (Claude).
const PROVIDERS = {
  anthropic: { key: 'ANTHROPIC_API_KEY', model: 'claude-sonnet-5-5' },
  gemini: {
    key: 'GEMINI_API_KEY',
    model: 'gemini-3.5-flash-lite',
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  },
  groq: {
    key: 'GROQ_API_KEY',
    model: 'llama-3.3-70b-versatile',
    url: 'https://api.groq.com/openai/v1/chat/completions',
  },
  openrouter: {
    key: 'OPENROUTER_API_KEY',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    url: 'https://openrouter.ai/api/v1/chat/completions',
  },
}

function pickProvider() {
  const want = (process.env.AI_PROVIDER || '').toLowerCase()
  if (PROVIDERS[want]) return want
  return Object.keys(PROVIDERS).find((k) => process.env[PROVIDERS[k].key]) || null
}

let anthropic = null

export async function ask(prompt, max = 4096) {
  const name = pickProvider()
  const p = name && PROVIDERS[name]
  if (!p || !process.env[p.key]) {
    throw new Error('AI is not set up yet. Add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY.')
  }
  const model = process.env.AI_MODEL || (name === 'anthropic' && process.env.ANTHROPIC_MODEL) || p.model

  if (name === 'anthropic') {
    if (!anthropic) anthropic = new Anthropic()
    const r = await anthropic.messages.create({
      model,
      max_tokens: max,
      messages: [{ role: 'user', content: prompt }],
    })
    return r.content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('')
  }

  const res = await fetch(p.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env[p.key] },
    body: JSON.stringify({ model, max_tokens: max, messages: [{ role: 'user', content: prompt }] }),
  })
  if (!res.ok) {
    const t = await res.text().catch(() => '')
    throw new Error('AI error ' + res.status + ' from ' + name + '. ' + t.slice(0, 200) + ' If the model is not found, set AI_MODEL.')
  }
  const j = await res.json()
  const out = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content
  if (!out) throw new Error('AI returned an empty answer. Try again.')
  return out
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
    'RULES: Answer using the course material below. For a greeting, reply briefly and invite a question. If the material covers the question only in part, answer with what it says and name what is missing. Say the material does not cover it only when nothing relevant appears, and then suggest asking the lecturer. Never add facts the material does not support. A short follow-up question refers to the earlier chat. Use simple words and short sentences. Give step-by-step steps or examples when asked. Name the source part in brackets, for example [Page 3].\n\n' +
    'COURSE MATERIAL:\n' + ctx + '\n\nEARLIER CHAT:\n' + history + '\n\nQUESTION: ' + question
  )
}
