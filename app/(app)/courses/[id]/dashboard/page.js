'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { PageHead, Stat, Pill, TopicRows, topicStats, initials } from '@/components/ui'

export default function Dashboard() {
  const { id } = useParams()
  const { course, sb } = useMe()
  const [students, setStudents] = useState([])
  const [attempts, setAttempts] = useState([])
  const [published, setPublished] = useState(0)

  useEffect(() => {
    ;(async () => {
      const { data: e } = await sb.from('enrollments').select('user_id,profiles(name)').eq('course_id', id)
      const { data: a } = await sb.from('attempts').select('user_id,topic,section,material_id,ok,created_at').eq('course_id', id)
      const { count } = await sb.from('questions').select('id', { count: 'exact', head: true }).eq('course_id', id).eq('status', 'published')
      setStudents(e || [])
      setAttempts(a || [])
      setPublished(count || 0)
    })()
  }, [id])

  const rows = students.map((s) => {
    const log = attempts.filter((a) => a.user_id === s.user_id)
    const ok = log.filter((l) => l.ok).length
    const last = log.length ? Math.max(...log.map((l) => new Date(l.created_at).getTime())) : 0
    return { name: (s.profiles && s.profiles.name) || 'Student', n: log.length, pct: log.length ? Math.round((100 * ok) / log.length) : null, last }
  })
  const avg = attempts.length ? Math.round((100 * attempts.filter((a) => a.ok).length) / attempts.length) : null

  return (
    <>
      <PageHead crumb={course?.title} title="Dashboard" />
      <div className="stats">
        <Stat k="Students" v={students.length} />
        <Stat k="Practising" v={rows.filter((r) => r.n).length} />
        <Stat k="Class average" v={avg == null ? '-' : avg + '%'} />
        <Stat k="Published questions" v={published} />
      </div>
      <div className="grid2">
        <div className="card">
          <h3>Students</h3>
          {!rows.length ? (
            <div className="empty">
              No students yet.
              <br />
              Share the join code <b>{course?.code}</b>
            </div>
          ) : (
            <table>
              <thead>
                <tr><th>Student</th><th>Answered</th><th>Score</th><th>Last active</th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <div className="av" style={{ width: 28, height: 28, fontSize: 11 }}>{initials(r.name)}</div>
                        {r.name}
                      </div>
                    </td>
                    <td>{r.n}</td>
                    <td><Pill p={r.pct} /></td>
                    <td className="mut">{r.last ? new Date(r.last).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h3>Topics to revisit</h3>
          {!attempts.length ? <div className="empty">Scores appear after students practise.</div> : <TopicRows stats={topicStats(attempts).slice(0, 6)} />}
        </div>
      </div>
    </>
  )
}
