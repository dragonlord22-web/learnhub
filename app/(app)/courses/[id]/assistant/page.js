'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { PageHead } from '@/components/ui'

export default function Assistant() {
  const { id } = useParams()
  const { course } = useMe()
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function send() {
    const q = text.trim()
    if (!q || busy) return
    setErr('')
    const history = msgs
    setMsgs([...msgs, { role: 'user', text: q }])
    setText('')
    setBusy(true)
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: id, message: q, history }),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'No answer came back.')
      setMsgs((m) => [...m, { role: 'assistant', text: j.text }])
    } catch (x) {
      setErr(x.message)
    }
    setBusy(false)
  }

  return (
    <>
      <PageHead crumb={course?.title} title="AI assistant" />
      {err && <div className="alert e">{err}</div>}
      <div className="card">
        {!msgs.length ? (
          <div className="empty">
            Ask anything about this course.
            <br />
            Try: "Explain page 3 in simple terms."
          </div>
        ) : (
          <div className="msgs">
            {msgs.map((m, i) => (
              <div key={i} className={'msg ' + (m.role === 'user' ? 'u' : 'a')}>{m.text}</div>
            ))}
            {busy && <div className="msg a">Thinking...</div>}
          </div>
        )}
        <textarea placeholder="Type your question" value={text} onChange={(e) => setText(e.target.value)} />
        <div style={{ marginTop: 10 }}>
          <button className="p" onClick={send} disabled={busy}>Ask</button>
        </div>
      </div>
    </>
  )
}
