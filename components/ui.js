export const TYPES = {
  mcq: 'Multiple choice',
  tf: 'True or false',
  fill: 'Fill in the gap',
  short: 'Short answer',
  theory: 'Theory or essay',
  match: 'Matching (German-type, to confirm)',
}

export const tone = (p) => (p == null ? 'no' : p >= 70 ? 'hi' : p >= 50 ? 'mid' : 'lo')

export const initials = (n) =>
  String(n || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase() || '?'

export function Pill({ p }) {
  return <span className={'pill ' + tone(p)}>{p == null ? 'No data' : p + '%'}</span>
}

export function Stat({ k, v }) {
  return (
    <div className="stat">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
    </div>
  )
}

export function Bar({ p }) {
  return (
    <div className="bar">
      <i className={tone(p)} style={{ width: p + '%' }} />
    </div>
  )
}

export function PageHead({ crumb, title, sub }) {
  return (
    <div className="ph">
      <div>
        {crumb && <div className="crumb">{crumb}</div>}
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
    </div>
  )
}

// log items: { topic, ok, section, material_id }
export function topicStats(log) {
  const t = {}
  log.forEach((l) => {
    const k = l.topic || 'General'
    t[k] = t[k] || { n: 0, ok: 0, miss: {} }
    t[k].n++
    if (l.ok) t[k].ok++
    else {
      const key = (l.material_id || '') + '|' + (l.section || '')
      t[k].miss[key] = (t[k].miss[key] || 0) + 1
    }
  })
  return Object.keys(t)
    .map((k) => ({ topic: k, n: t[k].n, ok: t[k].ok, pct: Math.round((100 * t[k].ok) / t[k].n), miss: t[k].miss }))
    .sort((a, b) => a.pct - b.pct)
}

export function TopicRows({ stats }) {
  return stats.map((t) => (
    <div className="t" key={t.topic}>
      <div className="row" style={{ marginBottom: 5 }}>
        <span className="grow">{t.topic}</span>
        <span className="mut">
          {t.pct}% &middot; {t.n} answered
        </span>
      </div>
      <Bar p={t.pct} />
    </div>
  ))
}

export function QuestionBody({ q }) {
  const p = q.payload
  return (
    <>
      <div style={{ margin: '8px 0' }}>
        <b>{p.q}</b>
      </div>
      {q.type === 'mcq' &&
        p.options.map((o, i) => (
          <div key={i} className={i === p.answer ? 'ok' : ''} style={{ fontSize: 14 }}>
            {'ABCD'[i]}. {o} {i === p.answer ? '✓' : ''}
          </div>
        ))}
      {q.type === 'tf' && (
        <div className="ok" style={{ fontSize: 14 }}>
          Answer: {p.answer ? 'True' : 'False'}
        </div>
      )}
      {q.type === 'fill' && (
        <div className="ok" style={{ fontSize: 14 }}>
          Answer: {p.answer}
        </div>
      )}
      {q.type === 'match' &&
        p.pairs.map((x, i) => (
          <div key={i} style={{ fontSize: 14 }}>
            {x.l} &rarr; <span className="ok">{x.r}</span>
          </div>
        ))}
      {(q.type === 'short' || q.type === 'theory') && (
        <div className="ok" style={{ fontSize: 14 }}>
          Model answer: {p.answer}
        </div>
      )}
      {p.explanation && (
        <div className="mut" style={{ marginTop: 6 }}>
          {p.explanation}
        </div>
      )}
    </>
  )
}
