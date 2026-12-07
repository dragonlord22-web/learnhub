'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { PageHead } from '@/components/ui'
import QuizPlayer, { buildItems } from '@/components/QuizPlayer'

export default function Practice() {
  const { id } = useParams()
  const { me, course, sb } = useMe()
  const [rows, setRows] = useState([])
  const [topic, setTopic] = useState('')
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    sb.from('questions').select('id,type,topic,section,material_id,payload').eq('course_id', id).eq('status', 'published').then(({ data }) => setRows(data || []))
  }, [id])

  const topics = [...new Set(rows.map((r) => r.topic).filter(Boolean))]

  function start() {
    const pool = rows.filter((r) => !topic || r.topic === topic)
    setItems(buildItems(pool, 10))
  }

  async function finish(res) {
    const { error } = await sb.from('attempts').insert(
      res.map((r) => ({ user_id: me.id, course_id: id, question_id: r.question_id, material_id: r.material_id, topic: r.topic, section: r.section, ok: r.ok }))
    )
    if (error) setErr('Your score could not be saved: ' + error.message)
  }

  return (
    <>
      <PageHead crumb={course?.title} title="Practice" />
      {err && <div className="alert e">{err}</div>}
      {!rows.length ? (
        <div className="empty">Your lecturer has not published practice questions yet.</div>
      ) : items ? (
        <QuizPlayer items={items} onFinish={finish} onExit={() => setItems(null)} />
      ) : (
        <div className="card">
          <h3>Start a practice test</h3>
          <div className="mut" style={{ marginBottom: 12 }}>{rows.length} questions available. Each test has up to 10.</div>
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">All topics</option>
            {topics.map((t) => <option key={t}>{t}</option>)}
          </select>
          <div style={{ marginTop: 12 }}>
            <button className="p" onClick={start}>Start</button>
          </div>
        </div>
      )}
    </>
  )
}
