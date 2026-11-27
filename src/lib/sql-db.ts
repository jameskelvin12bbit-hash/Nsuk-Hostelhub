import mysql, { type Pool, type PoolConnection } from 'mysql2/promise'
import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'

let pool: Pool | undefined
const required = [
  ['DB_HOST', 'TIDB_HOST'],
  ['DB_USER', 'TIDB_USER'],
  ['DB_PASSWORD', 'TIDB_PASSWORD'],
  ['DB_NAME', 'TIDB_DATABASE'],
] as const

const configValue = (primary: string, tidbName: string) =>
  process.env[primary] || process.env[tidbName]

export function missingSqlConfiguration() {
  return required
    .filter(([primary, tidbName]) => !configValue(primary, tidbName))
    .map(([primary]) => primary)
}

export function databaseSetupMessage(error: unknown) {
  const missing = missingSqlConfiguration()
  if (missing.length) {
    const alternatives: Record<string, string> = {
      DB_HOST: 'DB_HOST or TIDB_HOST',
      DB_USER: 'DB_USER or TIDB_USER',
      DB_PASSWORD: 'DB_PASSWORD or TIDB_PASSWORD',
      DB_NAME: 'DB_NAME or TIDB_DATABASE',
    }
    return `Login service is not configured. Add ${missing.map((key) => alternatives[key]).join(', ')} to the server environment, then restart or redeploy.`
  }

  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  const message = error instanceof Error ? error.message : ''
  if (code === 'ER_NO_SUCH_TABLE' || /doesn't exist|does not exist/i.test(message)) {
    return 'The MySQL database is reachable, but its schema is missing. Run migrations/001_create_hostelhub.sql against the configured database.'
  }
  if (code === 'ER_BAD_DB_ERROR') {
    return 'The configured MySQL database was not found. Correct DB_NAME or TIDB_DATABASE, then run migrations/001_create_hostelhub.sql.'
  }
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'EHOSTUNREACH', 'CERT_HAS_EXPIRED', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'].includes(code)) {
    return 'MySQL could not be reached. Check the DB_HOST/TIDB_HOST, DB_PORT/TIDB_PORT and DB_SSL settings, provider TLS requirements, and network allowlist.'
  }
  return 'The login database is unavailable. Check the server logs and confirm that MySQL is reachable and the schema migration has been applied.'
}

export type HostelUser = {
  id: number
  full_name: string
  registration_number: string | null
  email: string
  password_hash?: string
  role: 'student' | 'staff' | 'admin'
  is_active: number | boolean
  staff_approval_status?: 'pending' | 'approved' | 'rejected' | null
  phone?: string | null
  faculty?: string | null
  department?: string | null
  academic_level?: string | null
  gender?: string | null
}

export function sqlPool(): Pool {
  const missing = missingSqlConfiguration()
  if (missing.length) throw new Error(`Missing database configuration: ${missing.join(', ')}`)
  if (!pool) {
    const host = configValue('DB_HOST', 'TIDB_HOST')
    const user = configValue('DB_USER', 'TIDB_USER')
    const password = configValue('DB_PASSWORD', 'TIDB_PASSWORD')
    const database = configValue('DB_NAME', 'TIDB_DATABASE')
    pool = mysql.createPool({
      host,
      port: Number(process.env.DB_PORT || process.env.TIDB_PORT || 3306),
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit: Number(process.env.DB_POOL_SIZE || 3),
      queueLimit: 0,
      enableKeepAlive: true,
      ssl: process.env.DB_SSL === 'false' ? undefined : { rejectUnauthorized: true },
      charset: 'utf8mb4',
      timezone: 'Z',
    })
  }
  return pool
}

export async function sqlTransaction<T>(work: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await sqlPool().getConnection()
  try {
    await connection.beginTransaction()
    const value = await work(connection)
    await connection.commit()
    return value
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export const SESSION_COOKIE = 'nsuk_session'
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export function makeSessionCookie(token: string, maxAge = SESSION_TTL_SECONDS): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
}

function getCookie(request: Request, name: string) {
  const value = request.headers.get('cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))
  if (!value) return null
  try { return decodeURIComponent(value.slice(name.length + 1)) } catch { return null }
}

export async function sqlCurrentUser(request: Request): Promise<HostelUser | null> {
  const rawToken = getCookie(request, SESSION_COOKIE)
  if (!rawToken) return null
  const [rows] = await sqlPool().execute(
    `SELECT u.id, u.full_name, u.registration_number, u.email, u.role, u.is_active,
            u.phone, u.faculty, u.department, u.academic_level, u.gender
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP() AND u.is_active = TRUE LIMIT 1`,
    [hashToken(rawToken)],
  )
  return (rows as HostelUser[])[0] ?? null
}

export async function createSqlSession(userId: number) {
  const token = randomBytes(32).toString('base64url')
  await sqlPool().execute(
    `INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))`,
    [hashToken(token), userId, SESSION_TTL_SECONDS],
  )
  return token
}

export async function authenticateSqlUser(email: string, password: string, role: 'student' | 'staff' | 'admin') {
  const [rows] = await sqlPool().execute(
    'SELECT id, full_name, registration_number, email, password_hash, role, is_active, staff_approval_status, phone, faculty, department, academic_level, gender FROM users WHERE email = ? LIMIT 1',
    [email],
  )
  const user = (rows as Array<HostelUser & { password_hash: string }>)[0]
  if (user && user.role === 'staff' && !user.is_active && user.staff_approval_status === 'pending' && role === 'staff' && await bcrypt.compare(password, user.password_hash)) {
    throw new Error('Your staff account is awaiting administrator approval.')
  }
  if (!user || !user.is_active || user.role !== role || !(await bcrypt.compare(password, user.password_hash))) {
    throw new Error('Invalid email or password for this portal.')
  }
  return user
}

export async function deleteSqlSession(request: Request) {
  const rawToken = getCookie(request, SESSION_COOKIE)
  if (rawToken) await sqlPool().execute('DELETE FROM sessions WHERE id = ?', [hashToken(rawToken)])
}

export function jsonResponse(data: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(data, { status, headers })
}

export function apiError(message: string, status = 400) {
  return jsonResponse({ error: message }, status)
}

export function validSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try { return new URL(origin).host === new URL(request.url).host } catch { return false }
}

export async function jsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value = await request.json()
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
  } catch { return null }
}

export function inputText(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

export function userDto(user: HostelUser) {
  return { id: user.id, fullName: user.full_name, registrationNumber: user.registration_number, matricNumber: user.registration_number, email: user.email, role: user.role, phone: user.phone, faculty: user.faculty, department: user.department, academicLevel: user.academic_level }
}
