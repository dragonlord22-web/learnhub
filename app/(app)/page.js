'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { api } from '@/lib/api'
import { PageHead, Stat } from '@/components/ui'

export default function Home() {
  const { me } = useMe()
  const router = useRouter()
  const lect = me.role === 'lecturer'
  const [data, setData] = useState({ courses: [], published: 0, answered: 0, correct: 0 })
  const [f, setF] = useState({ title: '', code: '' })
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api('/api/courses').then(setData).catch((x) => setErr(x.message))
  useEffect(() => { load() }, [])

  async function create() {
    setErr('')
    if (!f.title.trim() || !f.code.trim()) return setErr('Add a title and a code.')
    setBusy(true)
    try {
      await api('/api/courses', { method: 'POST', body: f })
      setF({ title: '', code: '' })
      await load()
    } catch (x) {
      setErr(x.message)
    }
    setBusy(false)
  }

  async function join() {
    setErr('')
    if (!code.trim()) return
    setBusy(true)
    try {
      await api('/api/courses/join', { method: 'POST', body: { code } })
      setCode('')
      await load()
    } catch (x) {
      setErr(x.message)
    }
    setBusy(false)
  }

  const { courses } = data
  const pct = data.answered ? Math.round((100 * data.correct) / data.answered) : null

  return (
    <>
      <PageHead
        title="Your courses"
        sub={lect ? 'Create a course, then upload your materials.' : 'Join a course with the code from your lecturer.'}
      />
      {err && <div className="alert e">{err}</div>}
      {lect ? (
        <div className="stats">
          <Stat k="Courses" v={courses.length} />
          <Stat k="Students" v={courses.reduce((a, c) => a + (c.students || 0), 0)} />
          <Stat k="Materials" v={courses.reduce((a, c) => a + (c.materials || 0), 0)} />
          <Stat k="Published questions" v={data.published} />
        </div>
      ) : (
        <div className="stats">
          <Stat k="Courses" v={courses.length} />
          <Stat k="Questions answered" v={data.answered} />
          <Stat k="Average score" v={pct == null ? '-' : pct + '%'} />
        </div>
      )}
      {lect ? (
        <div className="card">
          <h3>New course</h3>
          <div className="row">
            <div className="grow" style={{ minWidth: 200 }}>
              <input type="text" placeholder="Course title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            </div>
            <div style={{ width: 160 }}>
              <input type="text" placeholder="Code, e.g. CSC101" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
            </div>
            <button className="p" onClick={create} disabled={busy}>Create</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <h3>Join a course</h3>
          <div className="row">
            <div className="grow">
              <input type="text" placeholder="Course code" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <button className="p" onClick={join} disabled={busy}>Join</button>
          </div>
        </div>
      )}
      {!courses.length && <div className="empty">{lect ? 'No courses yet.' : 'You have not joined a course.'}</div>}
      <div className="grid">
        {courses.map((c) => (
          <div className="ccard" key={c.id} onClick={() => router.push('/courses/' + c.id)}>
            <span className="chip">{c.code}</span>
            <b>{c.title}</b>
            <div className="mut">
              {lect ? c.students + ' students · ' : ''}
              {c.materials} materials
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
