'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useMe } from '@/components/Shell'
import { api } from '@/lib/api'
import { PageHead, Stat, Pill, TopicRows, topicStats } from '@/components/ui'

export default function Progress() {
  const { id } = useParams()
  const { course } = useMe()
  const [log, setLog] = useState(null)
  const [mats, setMats] = useState({})
  const [err, setErr] = useState('')

  useEffect(() => {
    ;(async () => {
      try {
        const a = await api('/api/courses/' + id + '/attempts')
        const m = await api('/api/courses/' + id + '/materials?light=1')
        setLog(a.attempts)
        setMats(Object.fromEntries(m.materials.map((x) => [x.id, x.name])))
      } catch (x) {
        setErr(x.message)
        setLog([])
      }
    })()
  }, [id])

  if (!log) return <p className="mut">Loading...</p>
  if (!log.length)
    return (
      <>
        <PageHead crumb={course?.title} title="My progress" />
        {err && <div className="alert e">{err}</div>}
        <div className="empty">Take a practice test to see your progress.</div>
      </>
    )

  const pct = Math.round((100 * log.filter((l) => l.ok).length) / log.length)
  const ts = topicStats(log)
  const weak = ts.filter((t) => t.pct < 70)

  return (
    <>
      <PageHead crumb={course?.title} title="My progress" />
      <div className="stats">
        <Stat k="Overall score" v={pct + '%'} />
        <Stat k="Questions answered" v={log.length} />
        <Stat k="Topics covered" v={ts.length} />
        <Stat k="Topics to improve" v={weak.length} />
      </div>
      <div className="grid2">
        <div className="card">
          <h3>Topics</h3>
          <TopicRows stats={ts} />
        </div>
        <div className="card">
          <h3>Study next</h3>
          {!weak.length && <div className="mut">Every topic is above 70%. Keep practising.</div>}
          {weak.slice(0, 5).map((t) => {
            const secs = Object.keys(t.miss)
              .sort((a, b) => t.miss[b] - t.miss[a])
              .slice(0, 3)
              .map((k) => {
                const [mid, sec] = k.split('|')
                return sec + ' of ' + (mats[mid] || 'the notes')
              })
            return (
              <div className="t" key={t.topic}>
                <b>{t.topic}</b> <Pill p={t.pct} />
                <div className="mut">Review {secs.join(', ') || 'the related notes'}</div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
