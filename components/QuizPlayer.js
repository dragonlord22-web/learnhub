'use client'
import { useState } from 'react'
import { TYPES, Stat, TopicRows, topicStats } from '@/components/ui'
import { norm } from '@/lib/text'

const shuffle = (a) => {
  a = a.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Turns database rows into quiz items with shuffled options.
export function buildItems(rows, max) {
  return shuffle(rows)
    .slice(0, max)
    .map((r) => {
      const it = { id: r.id, type: r.type, topic: r.topic, section: r.section, material_id: r.material_id, ...r.payload }
      if (it.type === 'mcq') {
        const idx = shuffle([0, 1, 2, 3])
        it.options = idx.map((i) => r.payload.options[i])
        it.answer = idx.indexOf(r.payload.answer)
      }
      if (it.type === 'match') it.rights = shuffle(it.pairs.map((p) => p.r))
      return it
    })
}

export default function QuizPlayer({ items, onFinish, onExit }) {
  const [i, setI] = useState(0)
  const [state, setState] = useState('ask') // ask | review | checked
  const [input, setInput] = useState(null)
  const [last, setLast] = useState(null)
  const [res, setRes] = useState([])
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')

  const q = items[i]

  function check() {
    setErr('')
    let ok = false
    if (input == null || input === '' || (Array.isArray(input) && (input.length < (q.pairs || []).length || input.some((v) => !v)))) {
      return setErr(q.type === 'match' ? 'Match every item.' : 'Add an answer first.')
    }
    if (q.type === 'mcq') ok = parseInt(input, 10) === q.answer
    else if (q.type === 'tf') ok = input === String(q.answer)
    else if (q.type === 'fill') ok = [q.answer].concat(q.alts || []).some((a) => norm(a) === norm(input))
    else if (q.type === 'match') ok = q.pairs.every((p, k) => input[k] === p.r)
    else {
      setLast({ val: input, ok: false })
      return setState('review')
    }
    setLast({ val: input, ok })
    setRes([...res, { ok, topic: q.topic, section: q.section, material_id: q.material_id, question_id: q.id }])
    setState('checked')
  }

  function selfMark(ok) {
    setLast({ ...last, ok })
    setRes([...res, { ok, topic: q.topic, section: q.section, material_id: q.material_id, question_id: q.id }])
    setState('checked')
  }

  function next() {
    if (i + 1 < items.length) {
      setI(i + 1)
      setState('ask')
      setInput(null)
      setLast(null)
      return
    }
    setDone(true)
    onFinish(res)
  }

  if (done) {
    const ok = res.filter((r) => r.ok).length
    return (
      <>
        <div className="stats">
          <Stat k="Score" v={Math.round((100 * ok) / res.length) + '%'} />
          <Stat k="Correct" v={ok + ' of ' + res.length} />
        </div>
        <div className="card">
          <h3>By topic</h3>
          <TopicRows stats={topicStats(res)} />
          <div style={{ marginTop: 14 }}>
            <button className="p" onClick={onExit}>Back to practice</button>
          </div>
        </div>
      </>
    )
  }

  const lock = state !== 'ask'
  const mark = (v) => (lock ? (String(v) === String(q.answer) ? 'right' : last && String(last.val) === String(v) ? 'wrong' : '') : '')

  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="chip">{TYPES[q.type]}</span>
        <span className="mut">Question {i + 1} of {items.length}</span>
      </div>
      <div className="bar" style={{ marginBottom: 16 }}>
        <i style={{ width: Math.round((100 * i) / items.length) + '%' }} />
      </div>
      <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 10 }}>{q.q}</div>
      {err && <div className="alert e">{err}</div>}

      {q.type === 'mcq' &&
        q.options.map((o, k) => (
          <label key={k} className={'opt ' + mark(k)}>
            <input type="radio" name="opt" disabled={lock} checked={String(input) === String(k)} onChange={() => setInput(String(k))} />
            <span>{o}</span>
          </label>
        ))}
      {q.type === 'tf' &&
        ['true', 'false'].map((v) => (
          <label key={v} className={'opt ' + mark(v)}>
            <input type="radio" name="opt" disabled={lock} checked={input === v} onChange={() => setInput(v)} />
            <span>{v === 'true' ? 'True' : 'False'}</span>
          </label>
        ))}
      {q.type === 'fill' && <input type="text" disabled={lock} value={input || ''} onChange={(e) => setInput(e.target.value)} placeholder="Your answer" />}
      {q.type === 'match' &&
        q.pairs.map((p, k) => (
          <div className="t" key={k}>
            <div style={{ marginBottom: 4 }}>{p.l}</div>
            <select
              disabled={lock}
              value={(input && input[k]) || ''}
              onChange={(e) => {
                const v = (input || q.pairs.map(() => '')).slice()
                v[k] = e.target.value
                setInput(v)
              }}
            >
              <option value="">Choose</option>
              {q.rights.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
        ))}
      {(q.type === 'short' || q.type === 'theory') && (
        <textarea disabled={lock} value={input || ''} onChange={(e) => setInput(e.target.value)} placeholder="Write your answer" />
      )}

      {state === 'ask' && (
        <div style={{ marginTop: 14 }}>
          <button className="p" onClick={check}>Check answer</button>
        </div>
      )}
      {state === 'review' && (
        <div className="card" style={{ margin: '14px 0 0', background: 'var(--bg)' }}>
          <b>Model answer</b>
          <div style={{ margin: '6px 0' }}>{q.answer}</div>
          {q.explanation && <div className="mut">{q.explanation}</div>}
          <div className="row" style={{ marginTop: 12 }}>
            <span>How did you do?</span>
            <button onClick={() => selfMark(true)}>I got it</button>
            <button onClick={() => selfMark(false)}>I missed it</button>
          </div>
        </div>
      )}
      {state === 'checked' && (
        <>
          <div style={{ marginTop: 14, fontWeight: 700 }} className={last.ok ? 'ok' : 'bad'}>{last.ok ? 'Correct' : 'Not correct'}</div>
          {q.type === 'fill' && <div>Answer: {q.answer}</div>}
          {q.type === 'match' && q.pairs.map((p, k) => <div key={k}>{p.l} &rarr; {p.r}</div>)}
          {q.type !== 'short' && q.type !== 'theory' && q.explanation && <div className="mut" style={{ marginTop: 4 }}>{q.explanation}</div>}
          <div className="mut" style={{ marginTop: 4 }}>Source: {q.section}</div>
          <div style={{ marginTop: 14 }}>
            <button className="p" onClick={next}>{i + 1 < items.length ? 'Next' : 'Finish'}</button>
          </div>
        </>
      )}
    </div>
  )
}
