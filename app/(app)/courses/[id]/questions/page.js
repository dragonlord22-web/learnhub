'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { PageHead, QuestionBody, TYPES } from '@/components/ui'

export default function Questions() {
  const { id } = useParams()
  const { course, sb } = useMe()
  const [mats, setMats] = useState([])
  const [qs, setQs] = useState([])
  const [mid, setMid] = useState('')
  const [n, setN] = useState('10')
  const [types, setTypes] = useState(['mcq', 'tf', 'fill', 'short', 'theory'])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  async function load() {
    const { data: m } = await sb.from('materials').select('id,name').eq('course_id', id).order('created_at', { ascending: false })
    const { data: q } = await sb.from('questions').select('id,type,topic,section,status,payload').eq('course_id', id).order('created_at', { ascending: false })
    setMats(m || [])
    setQs(q || [])
    if (m && m.length && !mid) setMid(m[0].id)
  }
  useEffect(() => { load() }, [id])

  const toggle = (t) => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])

  async function generate() {
    setErr('')
    setInfo('')
    if (!types.length) return setErr('Pick at least one question type.')
    setBusy(true)
    try {
      const r = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ materialId: mid, count: parseInt(n, 10), types }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Generation failed.')
      setInfo(j.added + ' draft questions added. Review them, then publish.')
      load()
    } catch (x) {
      setErr(x.message)
    }
    setBusy(false)
  }

  async function setStatus(qid, status) {
    await sb.from('questions').update({ status }).eq('id', qid)
    load()
  }
  async function del(qid) {
    await sb.from('questions').delete().eq('id', qid)
    load()
  }
  async function publishAll() {
    await sb.from('questions').update({ status: 'published' }).eq('course_id', id).eq('status', 'draft')
    load()
  }

  const drafts = qs.filter((q) => q.status !== 'published').length

  return (
    <>
      <PageHead crumb={course?.title} title="Questions" />
      {err && <div className="alert e">{err}</div>}
      {info && <div className="alert i">{info}</div>}
      {!mats.length ? (
        <div className="empty">Upload a material first.</div>
      ) : (
        <div className="card">
          <h3>Generate with AI</h3>
          <div className="row" style={{ marginBottom: 12 }}>
            <div className="grow" style={{ minWidth: 200 }}>
              <select value={mid} onChange={(e) => setMid(e.target.value)}>
                {mats.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div style={{ width: 150 }}>
              <select value={n} onChange={(e) => setN(e.target.value)}>
                {['5', '10', '15', '20'].map((x) => <option key={x} value={x}>{x} questions</option>)}
              </select>
            </div>
          </div>
          <div>
            {Object.keys(TYPES).map((t) => (
              <label className="cb" key={t}>
                <input type="checkbox" checked={types.includes(t)} onChange={() => toggle(t)} />
                <span>{TYPES[t]}</span>
              </label>
            ))}
          </div>
          <div className="row" style={{ marginTop: 6 }}>
            <button className="p" onClick={generate} disabled={busy}>{busy ? 'Generating...' : 'Generate'}</button>
            <span className="mut">Questions come only from the chosen file and stay drafts until you publish.</span>
          </div>
        </div>
      )}
      <div className="row" style={{ margin: '20px 0 12px' }}>
        <h3 className="grow" style={{ margin: 0 }}>Question bank <span className="chip g">{qs.length}</span></h3>
        {drafts > 0 && <button className="p" onClick={publishAll}>Publish all drafts ({drafts})</button>}
      </div>
      {!qs.length && <div className="empty">No questions yet.</div>}
      {qs.map((q) => {
        const pub = q.status === 'published'
        return (
          <div className="card" key={q.id}>
            <div className="row">
              <span className="chip">{TYPES[q.type]}</span>
              <span className={'pill ' + (pub ? 'hi' : 'no')}>{pub ? 'Published' : 'Draft'}</span>
              <span className="mut">{q.topic}{q.section ? ' · ' + q.section : ''}</span>
            </div>
            <QuestionBody q={q} />
            <div className="row" style={{ marginTop: 12 }}>
              <button onClick={() => setStatus(q.id, pub ? 'draft' : 'published')}>{pub ? 'Unpublish' : 'Publish'}</button>
              <button className="d" onClick={() => del(q.id)}>Delete</button>
            </div>
          </div>
        )
      })}
    </>
  )
}
