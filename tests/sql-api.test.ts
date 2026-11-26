import { afterEach, describe, expect, it, vi } from 'vitest'

const execute = vi.fn()
const createPool = vi.fn(() => ({ execute, getConnection: vi.fn(), query: vi.fn() }))
const hash = vi.fn(async () => 'bcrypt-hash')

vi.mock('mysql2/promise', () => ({
  default: { createPool },
}))
vi.mock('bcryptjs', () => ({ default: { hash } }))

describe('MySQL API handlers', () => {
  afterEach(() => {
    execute.mockReset()
    hash.mockClear()
    delete process.env.DB_HOST
    delete process.env.DB_USER
    delete process.env.DB_PASSWORD
    delete process.env.DB_NAME
    delete process.env.TIDB_HOST
    delete process.env.TIDB_PORT
    delete process.env.TIDB_USER
    delete process.env.TIDB_PASSWORD
    delete process.env.TIDB_DATABASE
    createPool.mockClear()
  })

  it('creates a student with a hash and server-assigned student role', async () => {
    process.env.TIDB_HOST = 'db.test'
    process.env.TIDB_PORT = '4000'
    process.env.TIDB_USER = 'user'
    process.env.TIDB_PASSWORD = 'password'
    process.env.TIDB_DATABASE = 'nsuk_hostelhub'
    execute.mockResolvedValueOnce([{ insertId: 7 }, []])
    const { POST: handler } = await import('../src/app/api/auth/register/route')
    const request = new Request('https://hostelhub.test/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://hostelhub.test' },
      body: JSON.stringify({ fullName: 'Ada Student', registrationNumber: 'NSU/26/1', email: 'ada@example.edu', password: 'long-password-123', passwordConfirmation: 'long-password-123', role: 'staff' }),
    })
    const response = await handler(request)
    expect(response.status).toBe(201)
    expect(execute.mock.calls[0][0]).toContain("'student'")
    expect(execute.mock.calls[0][1]).toContain('bcrypt-hash')
    expect(execute.mock.calls[0][1]).not.toContain('long-password-123')
    expect(createPool).toHaveBeenCalledWith(expect.objectContaining({
      host: 'db.test',
      port: 4000,
      user: 'user',
      password: 'password',
      database: 'nsuk_hostelhub',
    }))
  })

  it('rejects mismatched confirmation without writing', async () => {
    const { POST: handler } = await import('../src/app/api/auth/register/route')
    const request = new Request('https://hostelhub.test/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://hostelhub.test' },
      body: JSON.stringify({ fullName: 'Ada Student', registrationNumber: 'NSU/26/1', email: 'ada@example.edu', password: 'long-password-123', passwordConfirmation: 'different-password' }),
    })
    const response = await handler(request)
    expect(response.status).toBe(400)
    expect(execute).not.toHaveBeenCalled()
  })

  it('reports the server-side SQL settings missing from the health endpoint', async () => {
    const { GET } = await import('../src/app/api/health/route')
    const response = await GET()
    const body = await response.json()

    expect(response.status).toBe(503)
    expect(body.database).toBe('unconfigured')
    expect(body.missingConfiguration).toEqual(expect.arrayContaining(['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']))
  })
})
