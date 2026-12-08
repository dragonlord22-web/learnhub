'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { api } from '@/lib/api'
import { PageHead, QuestionBody, TYPES } from '@/components/ui'

export default function Questions() {
  const { id } = useParams()
  const { course } = useMe()
  const [mats, setMats] = useState([])
  const [qs, setQs] = useState([])
  const [mid, setMid] = useState('')
  const [n, setN] = useState('10')
  const [types, setTypes] = useState(['mcq', 'tf', 'fill', 'short', 'theory'])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  async function load() {
    try {
      const m = await api('/api/courses/' + id + '/materials?light=1')
      const q = await api('/api/courses/' + id + '/questions')
      setMats(m.materials)
      setQs(q.questions)
      if (m.materials.length && !mid) setMid(m.materials[0].id)
    } catch (x) {
      setErr(x.message)
    }
  }
  useEffect(() => { load() }, [id])

  const toggle = (t) => setTypes(types.includes(t) ? types.filter((x) => x !== t) : [...types, t])

  async function generate() {
    setErr('')
    setInfo('')
    if (!types.length) return setErr('Pick at least one question type.')
    setBusy(true)
    try {
      const j = await api('/api/generate', { method: 'POST', body: { materialId: mid, count: parseInt(n, 10), types } })
      setInfo(j.added + ' draft questions added. Review them, then publish.')
      await load()
    } catch (x) {
      setErr(x.message)
    }
    setBusy(false)
  }

  async function act(fn) {
    try {
      await fn()
      await load()
    } catch (x) {
      setErr(x.message)
    }
  }
  const setStatus = (qid, status) => act(() => api('/api/questions/' + qid, { method: 'PATCH', body: { status } }))
  const del = (qid) => act(() => api('/api/questions/' + qid, { method: 'DELETE' }))
  const publishAll = () => act(() => api('/api/courses/' + id + '/questions/publish-all', { method: 'POST' }))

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
