import 'server-only'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { authenticateSqlUser, createSqlSession, SESSION_COOKIE, sqlCurrentUser, type HostelUser } from './sql-db'

export async function currentUser(): Promise<HostelUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  if (!token) return null
  return sqlCurrentUser(new Request('https://localhost/', { headers: { cookie: `${SESSION_COOKIE}=${encodeURIComponent(token)}` } }))
}

export async function requireAppUser(roles?: string[]) {
  const user = await currentUser()
  if (!user) redirect('/login')
  if (roles && !roles.includes(user.role)) redirect(user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/dashboard')
  return user
}

export async function loginAppUser(email: string, password: string, portal: 'student' | 'staff' | 'admin' = 'student') {
  const user = await authenticateSqlUser(email, password, portal)
  const token = await createSqlSession(user.id)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })
  return user
}

export async function logoutAppUser() {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE)
}
