'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function Login() {
  const sb = createClient()
  const router = useRouter()
  const [mode, setMode] = useState('signin')
  const [f, setF] = useState({ email: '', password: '', name: '', role: 'student' })
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setErr('')
    setInfo('')
    setBusy(true)
    if (mode === 'signup') {
      const { data, error } = await sb.auth.signUp({
        email: f.email,
        password: f.password,
        options: { data: { name: f.name.trim(), role: f.role } },
      })
      if (error) setErr(error.message)
      else if (!data.session) setInfo('Check your email to confirm your account, then sign in.')
      else {
        router.replace('/')
        router.refresh()
      }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: f.email, password: f.password })
      if (error) setErr(error.message)
      else {
        router.replace('/')
        router.refresh()
      }
    }
    setBusy(false)
  }

  return (
    <div className="authwrap">
      <form className="card authcard" onSubmit={submit}>
        <div className="logo" style={{ paddingBottom: 6 }}>
          <div className="mark">L</div>
          <span>Learn Hub</span>
        </div>
        <h3 style={{ fontSize: 20, margin: '4px 0 14px' }}>{mode === 'signin' ? 'Sign in' : 'Create your account'}</h3>
        {err && <div className="alert e">{err}</div>}
        {info && <div className="alert i">{info}</div>}
        {mode === 'signup' && (
          <>
            <div className="t">
              <input type="text" placeholder="Full name" value={f.name} onChange={set('name')} required />
            </div>
            <div className="t">
              <select value={f.role} onChange={set('role')}>
                <option value="student">I am a student</option>
                <option value="lecturer">I am a lecturer</option>
              </select>
            </div>
          </>
        )}
        <div className="t">
          <input type="text" placeholder="Email" value={f.email} onChange={set('email')} autoComplete="email" required />
        </div>
        <div className="t">
          <input type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set('password')} minLength={8} required />
        </div>
        <button className="p" style={{ width: '100%', marginTop: 6 }} disabled={busy}>
          {busy ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
        <div className="mut" style={{ marginTop: 14, textAlign: 'center' }}>
          {mode === 'signin' ? 'New here? ' : 'Have an account? '}
          <a className="lnk" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setErr(''); setInfo('') }}>
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </a>
        </div>
      </form>
    </div>
  )
}
