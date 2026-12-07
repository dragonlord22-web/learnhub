'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { initials } from '@/components/ui'

const Ctx = createContext(null)
export const useMe = () => useContext(Ctx)

const Icons = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  book: 'M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM4 17a3 3 0 0 1 3-3h11',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
}
const Ico = ({ n }) => (
  <svg viewBox="0 0 24 24">
    <path d={Icons[n]} />
  </svg>
)

export default function Shell({ children }) {
  const sb = createClient()
  const router = useRouter()
  const path = usePathname()
  const params = useParams()
  const [me, setMe] = useState(null)
  const [course, setCourse] = useState(null)

  useEffect(() => {
    ;(async () => {
      const { data } = await sb.auth.getUser()
      if (!data.user) return router.replace('/login')
      const { data: p } = await sb.from('profiles').select('id,name,role').eq('id', data.user.id).single()
      setMe(p)
    })()
  }, [])

  useEffect(() => {
    if (!params.id) return setCourse(null)
    sb.from('courses').select('id,title,code,lecturer_id').eq('id', params.id).maybeSingle().then(({ data }) => setCourse(data))
  }, [params.id])

  async function signOut() {
    await sb.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  if (!me) return <div className="main"><p className="mut">Loading...</p></div>

  const lect = me.role === 'lecturer'
  const base = course ? '/courses/' + course.id : null
  const tabs = lect
    ? [['dashboard', 'Dashboard', 'chart'], ['materials', 'Materials', 'book'], ['questions', 'Questions', 'list'], ['assistant', 'AI assistant', 'chat']]
    : [['materials', 'Materials', 'book'], ['practice', 'Practice', 'target'], ['progress', 'My progress', 'chart'], ['assistant', 'AI assistant', 'chat']]

  return (
    <Ctx.Provider value={{ me, course, sb }}>
      <div className="shell">
        <aside className="side">
          <div className="logo">
            <div className="mark">L</div>
            <span className="t2">Learn Hub</span>
          </div>
          <Link className={'nav ' + (!base ? 'on' : '')} href="/">
            <Ico n="grid" />
            Courses
          </Link>
          {base && (
            <>
              <div className="lbl">{course?.code}</div>
              {tabs.map(([k, label, ic]) => (
                <Link key={k} className={'nav ' + (path === base + '/' + k ? 'on' : '')} href={base + '/' + k}>
                  <Ico n={ic} />
                  {label}
                </Link>
              ))}
            </>
          )}
          <div className="who">
            <div className="av">{initials(me.name)}</div>
            <div className="grow">
              <div style={{ fontSize: 14, fontWeight: 600 }}>{me.name || 'User'}</div>
              <div className="mut" style={{ fontSize: 12.5, textTransform: 'capitalize' }}>
                {me.role} &middot; <a className="lnk" onClick={signOut}>Sign out</a>
              </div>
            </div>
          </div>
        </aside>
        <main className="main">{children}</main>
      </div>
    </Ctx.Provider>
  )
}
