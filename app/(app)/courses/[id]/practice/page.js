'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { api } from '@/lib/api'
import { PageHead } from '@/components/ui'
import QuizPlayer, { buildItems } from '@/components/QuizPlayer'

export default function Practice() {
  const { id } = useParams()
  const { course } = useMe()
  const [rows, setRows] = useState([])
  const [topic, setTopic] = useState('')
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api('/api/courses/' + id + '/questions').then((j) => setRows(j.questions)).catch((x) => setErr(x.message))
  }, [id])

  const topics = [...new Set(rows.map((r) => r.topic).filter(Boolean))]

  function start() {
    setItems(buildItems(rows.filter((r) => !topic || r.topic === topic), 10))
  }

  async function finish(results) {
    try {
      await api('/api/courses/' + id + '/attempts', { method: 'POST', body: { results } })
    } catch (x) {
      setErr('Your score could not be saved: ' + x.message)
    }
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
