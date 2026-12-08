'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'

export default function Login() {
  const router = useRouter()
  const [mode, setMode] = useState('signin')
  const [f, setF] = useState({ email: '', password: '', name: '', role: 'student', lecturerCode: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      await api(mode === 'signup' ? '/api/auth/signup' : '/api/auth/signin', { method: 'POST', body: f })
      router.replace('/')
      router.refresh()
    } catch (x) {
      setErr(x.message)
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
            {f.role === 'lecturer' && (
              <div className="t">
                <input type="text" placeholder="Lecturer code (if your school gave one)" value={f.lecturerCode} onChange={set('lecturerCode')} />
              </div>
            )}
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
          <a className="lnk" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setErr('') }}>
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </a>
        </div>
      </form>
    </div>
  )
}
