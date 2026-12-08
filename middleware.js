import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

export async function middleware(req) {
  const path = req.nextUrl.pathname
  const token = req.cookies.get('session')?.value
  let ok = false
  if (token && process.env.SESSION_SECRET) {
    try {
      await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET))
      ok = true
    } catch {}
  }
  if (path.startsWith('/api/')) return NextResponse.next()
  if (!ok && !path.startsWith('/login')) return NextResponse.redirect(new URL('/login', req.url))
  if (ok && path.startsWith('/login')) return NextResponse.redirect(new URL('/', req.url))
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
