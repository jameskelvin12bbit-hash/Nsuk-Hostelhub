import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const execute = vi.fn()
const connection = { execute }
type FakeConnection = { execute: typeof execute }
const sqlTransaction = vi.fn(async (work: (connection: FakeConnection) => Promise<unknown>) => work(connection))
const sqlPoolExecute = vi.fn()
const hash = vi.fn(async () => 'hashed-password')

vi.mock('next/navigation', () => ({
  redirect: (destination: string) => { throw new Error(`NEXT_REDIRECT:${destination}`) },
}))
vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('bcryptjs', () => ({ default: { hash } }))
vi.mock('@/lib/app-auth', () => ({ currentUser: vi.fn(), loginAppUser: vi.fn(), logoutAppUser: vi.fn() }))
vi.mock('@/lib/sql-db', () => ({
  databaseSetupMessage: vi.fn(),
  deleteSqlSession: vi.fn(),
  sqlPool: () => ({ execute: sqlPoolExecute }),
  sqlTransaction,
}))

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

describe('hosted admin and staff access setup', () => {
  beforeEach(() => {
    process.env.ADMIN_SETUP_SECRET = 'a'.repeat(64)
    execute.mockReset()
    sqlPoolExecute.mockReset()
    sqlTransaction.mockClear()
    hash.mockClear()
  })

  afterEach(() => {
    delete process.env.ADMIN_SETUP_SECRET
  })

  it('creates the first admin once and redirects to admin sign-in', async () => {
    execute
      .mockResolvedValueOnce([{ affectedRows: 1 }, undefined])
      .mockResolvedValueOnce([[], undefined])
      .mockResolvedValueOnce([{ insertId: 7 }, undefined])
    const { bootstrapFirstAdmin } = await import('../src/app/(frontend)/actions')

    await expect(bootstrapFirstAdmin(form({
      setupSecret: 'a'.repeat(64),
      fullName: 'Hostel Admin',
      email: 'admin@example.edu',
      password: 'secure-admin-password',
      passwordConfirmation: 'secure-admin-password',
    }))).rejects.toThrow('NEXT_REDIRECT:/admin/login?created=true')

    expect(execute).toHaveBeenCalledTimes(3)
    expect(execute.mock.calls[0][0]).toContain('admin-bootstrap-complete')
    expect(execute.mock.calls[2][0]).toContain("'admin', TRUE")
    expect(execute.mock.calls[2][1]).toEqual(['Hostel Admin', 'admin@example.edu', 'hashed-password'])
  })

  it('rejects an incorrect bootstrap key before touching the database', async () => {
    const { bootstrapFirstAdmin } = await import('../src/app/(frontend)/actions')

    await expect(bootstrapFirstAdmin(form({
      setupSecret: 'wrong-secret',
      fullName: 'Hostel Admin',
      email: 'admin@example.edu',
      password: 'secure-admin-password',
      passwordConfirmation: 'secure-admin-password',
    }))).rejects.toThrow('The%20setup%20key%20is%20incorrect.')

    expect(sqlTransaction).not.toHaveBeenCalled()
    expect(execute).not.toHaveBeenCalled()
  })

  it('creates public staff applications inactive and pending approval', async () => {
    sqlPoolExecute.mockResolvedValueOnce([{ insertId: 9 }, undefined])
    const { registerStaffApplication } = await import('../src/app/(frontend)/actions')

    await expect(registerStaffApplication(form({
      fullName: 'Hostel Staff Applicant',
      email: 'staff@example.edu',
      password: 'secure-staff-password',
      passwordConfirmation: 'secure-staff-password',
    }))).rejects.toThrow('NEXT_REDIRECT:/staff/register?submitted=true')

    expect(sqlPoolExecute.mock.calls[0][0]).toContain("'staff', FALSE, 'pending'")
    expect(sqlPoolExecute.mock.calls[0][1]).toEqual(['Hostel Staff Applicant', 'staff@example.edu', 'hashed-password'])
  })
})
