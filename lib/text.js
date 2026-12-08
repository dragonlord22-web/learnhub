// Text is stored with markers like [[Page 3]] or [[Slide 4]].

export function sections(text) {
  const out = []
  const re = /\[\[(Page|Slide) (\d+)\]\]/g
  let m
  let last = 0
  let label = null
  const push = (lab, t) => {
    t = t.trim()
    if (t) out.push({ label: lab, text: t })
  }
  while ((m = re.exec(text))) {
    push(label, text.slice(last, m.index))
    label = m[1] + ' ' + m[2]
    last = re.lastIndex
  }
  push(label, text.slice(last))
  if (out.length === 1 && out[0].label === null) {
    const t = out[0].text
    out.length = 0
    for (let i = 0, n = 1; i < t.length; i += 1800, n++) out.push({ label: 'Part ' + n, text: t.slice(i, i + 1800) })
  }
  return out.map((s, i) => ({ label: s.label || 'Part ' + (i + 1), text: s.text }))
}

export function pickContext(mats, budget) {
  const all = []
  mats.forEach((m) => sections(m.text || '').forEach((s) => all.push({ mat: m.name, label: s.label, text: s.text })))
  const total = all.reduce((a, s) => a + s.text.length, 0)
  const step = Math.max(1, Math.ceil(total / budget))
  const kept = all.filter((_, i) => i % step === 0)
  const each = Math.floor(budget / Math.max(1, kept.length))
  return kept
    .map((s) => '[' + s.mat + ' / ' + s.label + ']\n' + s.text.slice(0, Math.max(each, 600)))
    .join('\n\n')
    .slice(0, budget + 2000)
}

export const norm = (s) =>
  String(s == null ? '' : s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()

const STOP = new Set('what whats does did is are was were the a an and or of to in on for with about mean meaning means explain tell me please how why when who which can could you your it its this that these those give simple simply define definition example examples'.split(' '))

const stem = (w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w)

export function retrieve(mats, query, k) {
  const words = [
    ...new Set(
      norm(query)
        .split(' ')
        .filter((w) => w.length > 2 && !STOP.has(w))
        .map(stem)
    ),
  ]
  const all = []
  mats.forEach((m) => sections(m.text || '').forEach((s) => all.push({ mat: m.name, label: s.label, text: s.text })))
  all.forEach((s) => {
    const t = norm(s.text)
    s.score = words.reduce((a, w) => a + Math.min(t.split(w).length - 1, 5), 0)
  })
  const top = all
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
  return (top.length ? top : all.slice(0, 4)).map((s) => '[' + s.mat + ' / ' + s.label + ']\n' + s.text).join('\n\n')
}
