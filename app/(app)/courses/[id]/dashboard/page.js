'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { api } from '@/lib/api'
import { PageHead, Stat, Pill, TopicRows, topicStats, initials } from '@/components/ui'

export default function Dashboard() {
  const { id } = useParams()
  const { course } = useMe()
  const [d, setD] = useState({ students: [], attempts: [], published: 0 })
  const [err, setErr] = useState('')

  useEffect(() => {
    api('/api/courses/' + id + '/dashboard').then(setD).catch((x) => setErr(x.message))
  }, [id])

  const rows = d.students.map((s) => ({
    name: s.name || 'Student',
    n: s.n,
    pct: s.n ? Math.round((100 * s.ok) / s.n) : null,
    last: s.last ? new Date(s.last).getTime() : 0,
  }))
  const avg = d.attempts.length ? Math.round((100 * d.attempts.filter((a) => a.ok).length) / d.attempts.length) : null

  return (
    <>
      <PageHead crumb={course?.title} title="Dashboard" />
      {err && <div className="alert e">{err}</div>}
      <div className="stats">
        <Stat k="Students" v={d.students.length} />
        <Stat k="Practising" v={rows.filter((r) => r.n).length} />
        <Stat k="Class average" v={avg == null ? '-' : avg + '%'} />
        <Stat k="Published questions" v={d.published} />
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
          {!d.attempts.length ? <div className="empty">Scores appear after students practise.</div> : <TopicRows stats={topicStats(d.attempts).slice(0, 6)} />}
        </div>
      </div>
    </>
  )
}
