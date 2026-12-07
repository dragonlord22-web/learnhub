'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { PageHead } from '@/components/ui'

const ext = (n) => {
  const m = String(n).toUpperCase().match(/\.(\w+)$/)
  return m ? m[1] : 'FILE'
}

export default function Materials() {
  const { id } = useParams()
  const { me, course, sb } = useMe()
  const lect = me.role === 'lecturer'
  const [mats, setMats] = useState([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  async function load() {
    const { data } = await sb.from('materials').select('id,name,text,chars,trimmed,created_at').eq('course_id', id).order('created_at', { ascending: false })
    setMats(data || [])
  }
  useEffect(() => { load() }, [id])

  async function upload(e) {
    const file = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!file) return
    setErr('')
    setInfo('')
    setBusy(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('courseId', id)
    try {
      const r = await fetch('/api/materials', { method: 'POST', body: fd })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Upload failed.')
      setInfo(j.trimmed ? 'Uploaded. The file was long, so only the first 120,000 characters are kept.' : 'Uploaded and indexed.')
      load()
    } catch (x) {
      setErr(x.message)
    }
    setBusy(false)
  }

  async function del(mid) {
    await sb.from('materials').delete().eq('id', mid)
    load()
  }

  return (
    <>
      <PageHead crumb={course?.title} title="Materials" />
      {err && <div className="alert e">{err}</div>}
      {info && <div className="alert i">{info}</div>}
      {busy && <div className="alert i">Reading the file...</div>}
      {lect && (
        <label className="drop">
          <input type="file" accept=".pdf,.docx,.pptx,.txt,.md" style={{ display: 'none' }} onChange={upload} disabled={busy} />
          <b>Upload a lecture material</b>
          PDF, Word, PowerPoint or text, up to 20 MB. Scanned PDFs are not supported yet.
        </label>
      )}
      {!mats.length && <div className="empty">No materials yet.</div>}
      {mats.map((m) => {
        const txt = (m.text || '').replace(/\[\[(Page|Slide) (\d+)\]\]/g, '\n--- $1 $2 ---\n').trim()
        const e = ext(m.name)
        return (
          <div className="card" key={m.id}>
            <div className="file">
              <div className={'ft ' + e}>{e}</div>
              <div className="grow">
                <b>{m.name}</b>
                <div className="mut">
                  {(m.chars || 0).toLocaleString()} characters{m.trimmed ? ' (trimmed)' : ''}
                </div>
              </div>
              {lect && <button className="d" onClick={() => del(m.id)}>Delete</button>}
            </div>
            <details>
              <summary>Read extracted text</summary>
              <pre>{txt.slice(0, 12000) + (txt.length > 12000 ? '\n...' : '')}</pre>
            </details>
          </div>
        )
      })}
    </>
  )
}
