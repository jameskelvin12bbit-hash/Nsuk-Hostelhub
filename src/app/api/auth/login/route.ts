import bcrypt from 'bcryptjs'
import { apiError, createSqlSession, databaseSetupMessage, inputText, jsonBody, jsonResponse, makeSessionCookie, sqlPool, userDto, validSameOrigin, type HostelUser } from '@/lib/sql-db'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!validSameOrigin(request)) return apiError('Request origin is not allowed.', 403)
  const body = await jsonBody(request)
  if (!body) return apiError('Send a valid JSON request.')
  const email = inputText(body.email, 254).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const portal = body.portal === 'staff' || body.portal === 'admin' ? body.portal : 'student'
  if (!email || !password) return apiError('Email and password are required.')

  try {
    const [rows] = await sqlPool().execute(
      'SELECT id, full_name, registration_number, email, password_hash, role, is_active, staff_approval_status, phone, faculty, department, academic_level, gender FROM users WHERE email = ? LIMIT 1',
      [email],
    )
    const user = (rows as Array<HostelUser & { password_hash: string }>)[0]
    if (user && user.role === 'staff' && !user.is_active && user.staff_approval_status === 'pending' && portal === 'staff' && await bcrypt.compare(password, user.password_hash)) {
      return apiError('Your staff account is awaiting administrator approval.', 403)
    }
    if (!user || !user.is_active || user.role !== portal || !(await bcrypt.compare(password, user.password_hash))) return apiError('Invalid email or password for this portal.', 401)
    const token = await createSqlSession(user.id)
    return jsonResponse({ user: userDto(user) }, 200, { 'Set-Cookie': makeSessionCookie(token), 'Cache-Control': 'no-store' })
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'UNKNOWN'
    console.error('[api/auth/login] Database sign-in failed', { code })
    return apiError(databaseSetupMessage(error), 503)
  }
}
