'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { PageHead, Stat } from '@/components/ui'

export default function Home() {
  const { me, sb } = useMe()
  const router = useRouter()
  const lect = me.role === 'lecturer'
  const [courses, setCourses] = useState([])
  const [attempts, setAttempts] = useState([])
  const [qCount, setQCount] = useState(0)
  const [f, setF] = useState({ title: '', code: '' })
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const { data } = await sb
      .from('courses')
      .select('id,title,code,enrollments(count),materials(count),questions(count)')
      .order('created_at', { ascending: false })
    setCourses(data || [])
    if (lect) {
      const { count } = await sb.from('questions').select('id', { count: 'exact', head: true }).eq('status', 'published')
      setQCount(count || 0)
    } else {
      const { data: a } = await sb.from('attempts').select('ok').eq('user_id', me.id)
      setAttempts(a || [])
    }
  }
  useEffect(() => { load() }, [])

  async function create() {
    setErr('')
    const title = f.title.trim()
    const c = f.code.toUpperCase().replace(/\s+/g, '')
    if (!title || !c) return setErr('Add a title and a code.')
    setBusy(true)
    const { error } = await sb.from('courses').insert({ title, code: c, lecturer_id: me.id })
    setBusy(false)
    if (error) return setErr(error.code === '23505' ? 'That code is taken.' : error.message)
    setF({ title: '', code: '' })
    load()
  }

  async function join() {
    setErr('')
    if (!code.trim()) return
    setBusy(true)
    const { error } = await sb.rpc('join_course', { p_code: code })
    setBusy(false)
    if (error) return setErr(error.message)
    setCode('')
    load()
  }

  const count = (c, k) => (c[k] && c[k][0] ? c[k][0].count : 0)
  const open = (c) => router.push('/courses/' + c.id)
  const pct = attempts.length ? Math.round((100 * attempts.filter((a) => a.ok).length) / attempts.length) : null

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
          <Stat k="Students" v={courses.reduce((a, c) => a + count(c, 'enrollments'), 0)} />
          <Stat k="Materials" v={courses.reduce((a, c) => a + count(c, 'materials'), 0)} />
          <Stat k="Published questions" v={qCount} />
        </div>
      ) : (
        <div className="stats">
          <Stat k="Courses" v={courses.length} />
          <Stat k="Questions answered" v={attempts.length} />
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
          <div className="ccard" key={c.id} onClick={() => open(c)}>
            <span className="chip">{c.code}</span>
            <b>{c.title}</b>
            <div className="mut">
              {lect ? count(c, 'enrollments') + ' students · ' : ''}
              {count(c, 'materials')} materials
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
