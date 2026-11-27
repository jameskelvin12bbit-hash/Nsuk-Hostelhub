'use server'

import { createHash, timingSafeEqual } from 'node:crypto'
import { redirect } from 'next/navigation'
import { currentUser, loginAppUser, logoutAppUser } from '@/lib/app-auth'
import bcrypt from 'bcryptjs'
import { databaseSetupMessage, deleteSqlSession, sqlPool, sqlTransaction } from '@/lib/sql-db'
import { cookies } from 'next/headers'

const text = (data: FormData, key: string, max = 500) =>
  String(data.get(key) ?? '').trim().slice(0, max)

const passwordValue = (data: FormData) => String(data.get('password') ?? '')

const fail = (path: string, message: string): never =>
  redirect(`${path}?error=${encodeURIComponent(message)}`)

export async function registerStudent(formData: FormData) {
  const fullName = text(formData, 'fullName', 120)
  const email = text(formData, 'email', 160).toLowerCase()
  const password = passwordValue(formData)
  const passwordConfirmation = String(formData.get('passwordConfirmation') ?? '')
  const matricNumber = text(formData, 'registrationNumber', 80).toUpperCase()
  if (!fullName || !email || !matricNumber) fail('/register', 'Enter your name, registration number, and email.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('/register', 'Enter a valid email address.')
  if (password !== passwordConfirmation) fail('/register', 'Passwords do not match.')
  if (password.length < 10 || password.length > 128) fail('/register', 'Password must be 10–128 characters.')
  if (matricNumber.length < 3) fail('/register', 'Enter a valid registration number.')
  if (!/^[A-Z0-9/.-]+$/.test(matricNumber)) fail('/register', 'Registration number contains unsupported characters.')

  try {
    const hash = await bcrypt.hash(password, 12)
    await sqlPool().execute(
      `INSERT INTO users (full_name, registration_number, email, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 'student', TRUE)`,
      [fullName, matricNumber, email, hash],
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') throw error
    if (typeof error === 'object' && error && 'code' in error && error.code === 'ER_DUP_ENTRY') {
      fail('/register', 'That email or registration number is already registered.')
    }
    const message = error instanceof Error ? error.message : 'Unknown registration failure'
    const safeMessage = [password, email, matricNumber].filter(Boolean).reduce(
      (redacted, value) => redacted.replaceAll(value, '[redacted]'),
      message,
    )
    console.error('[student-registration] Account creation failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
      status: typeof error === 'object' && error && 'status' in error ? error.status : undefined,
      message: safeMessage,
    })

    if (/unique|duplicate|already exists/i.test(safeMessage)) {
      fail('/register', 'That email or matriculation number is already registered. Check the details or use another one.')
    }
    fail('/register', 'Account creation failed. Please try again; if this continues, contact the system administrator.')
  }
  redirect('/login?created=true')
}

export async function login(formData: FormData) {
  const email = text(formData, 'email', 160).toLowerCase()
  const password = passwordValue(formData)
  const requestedPortal = text(formData, 'portal', 20)
  const portal = requestedPortal === 'staff' || requestedPortal === 'admin' ? requestedPortal : 'student'
  const destinations = { student: '/dashboard', staff: '/staff', admin: '/admin' }
  const destination = destinations[portal]
  if (!email || !password) fail(portal === 'admin' ? '/admin/login' : portal === 'staff' ? '/staff/login' : '/login', 'Enter your email and password.')
  let user: Awaited<ReturnType<typeof loginAppUser>> | null = null
  try {
    user = await loginAppUser(email, password, portal)
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') throw error
    const loginPath = portal === 'admin' ? '/admin/login' : portal === 'staff' ? '/staff/login' : '/login'
    const invalidCredentials = error instanceof Error && /invalid email or password/i.test(error.message)
    const pendingApproval = error instanceof Error && /awaiting administrator approval/i.test(error.message)
    if (!invalidCredentials && !pendingApproval) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'UNKNOWN'
      console.error('[auth-login] Database sign-in failed', { code })
    }
    const message = pendingApproval ? error.message : invalidCredentials ? 'Invalid email or password.' : databaseSetupMessage(error)
    fail(loginPath, message)
  }
  if (!user) return fail(portal === 'admin' ? '/admin/login' : portal === 'staff' ? '/staff/login' : '/login', 'Invalid email or password.')
  const role = user.role
  if (destination === '/staff' && role !== 'staff') {
    await logoutAppUser()
    fail('/staff/login', 'This account does not have staff access.')
  }
  if (destination === '/admin' && role !== 'admin') {
    await logoutAppUser()
    fail('/admin/login', 'This account does not have administrator access.')
  }
  if (destination === '/dashboard' && role !== 'student') {
    await logoutAppUser()
    fail('/login', 'Use the staff portal to sign in to a staff account.')
  }
  redirect(destination)
}

export async function logout() {
  const cookieStore = await cookies()
  const token = cookieStore.get('nsuk_session')?.value
  if (token) {
    await deleteSqlSession(new Request('https://localhost/', { headers: { cookie: `nsuk_session=${encodeURIComponent(token)}` } })).catch(() => undefined)
  }
  await logoutAppUser()
  redirect('/')
}

export async function submitComplaint(formData: FormData) {
  const user = await currentUser()
  if (!user || user.role !== 'student') return fail('/login', 'Sign in as a student to continue.')
  const hostel = text(formData, 'hostel', 160)
  const category = text(formData, 'category', 80)
  const subject = text(formData, 'subject', 180)
  const description = text(formData, 'description', 3000)
  const roomInformation = text(formData, 'roomInformation', 50)
  if (!hostel || !category || !subject || description.length < 20) fail('/complaints/new', 'Complete all required complaint details.')
  const allowedCategories = ['plumbing', 'electricity', 'sanitation', 'damaged facilities', 'security', 'other']
  if (!allowedCategories.includes(category.toLowerCase())) fail('/complaints/new', 'Select a valid complaint category.')
  try {
    await sqlPool().execute(
      `INSERT INTO complaints (student_id, title, category, hostel_name, room_number, description, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [user.id, subject, category.toLowerCase().replaceAll(' ', '_'), hostel, roomInformation || null, description],
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') throw error
    console.error('[student-complaint] insert failed', error instanceof Error ? error.message : 'unknown failure')
    fail('/complaints/new', 'Unable to submit the complaint. Check the selected hostel and category.')
  }
  redirect('/complaints?success=Complaint submitted and routed to hostel staff.')
}

export async function updateComplaint(formData: FormData) {
  const user = await currentUser()
  if (!user) return fail('/staff/login', 'Staff access is required.')
  if (user.role !== 'staff') return fail('/staff/login', 'Staff access is required.')
  const complaint = Number(text(formData, 'complaint', 16))
  const statusValue = text(formData, 'status', 40)
  const publicResponse = text(formData, 'publicResponse', 10000)
  if (!Number.isSafeInteger(complaint) || complaint < 1 || !publicResponse) fail('/staff/complaints', 'A complaint and student-facing response are required.')
  const status = statusValue === 'in-progress' ? 'in_progress' : statusValue
  if (!['pending', 'in_progress', 'resolved'].includes(status)) fail('/staff/complaints', 'Select a valid complaint status.')
  if (status === 'resolved' && publicResponse.length < 10) fail('/staff/complaints', 'Enter a resolution response before marking resolved.')
  await sqlTransaction(async (connection) => {
    const [rows] = await connection.execute('SELECT status FROM complaints WHERE id = ? FOR UPDATE', [complaint])
    const previous = (rows as Array<{ status: string }>)[0]
    if (!previous) throw new Error('Complaint not found.')
    await connection.execute(
      'UPDATE complaints SET status = ?, staff_response = ?, assigned_staff_id = ?, resolved_at = ? WHERE id = ?',
      [status, publicResponse, user.id, status === 'resolved' ? new Date() : null, complaint],
    )
    await connection.execute(
      'INSERT INTO complaint_updates (complaint_id, staff_id, previous_status, new_status, response) VALUES (?, ?, ?, ?, ?)',
      [complaint, user.id, previous.status, status, publicResponse],
    )
  }).catch((error) => {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') throw error
    fail('/staff/complaints', error instanceof Error && error.message === 'Complaint not found.' ? error.message : 'Could not save complaint update.')
  })
  redirect('/staff/complaints?success=Complaint updated.')
}

export async function registerStaffApplication(formData: FormData) {
  const fullName = text(formData, 'fullName', 160)
  const email = text(formData, 'email', 254).toLowerCase()
  const password = passwordValue(formData)
  const confirmation = String(formData.get('passwordConfirmation') ?? '')
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('/staff/register', 'Enter your full name and a valid email address.')
  if (password.length < 10 || password.length > 128) fail('/staff/register', 'Password must be 10–128 characters.')
  if (password !== confirmation) fail('/staff/register', 'Passwords do not match.')
  try {
    const hash = await bcrypt.hash(password, 12)
    await sqlPool().execute(
      `INSERT INTO users (full_name, registration_number, email, password_hash, role, is_active, staff_approval_status)
       VALUES (?, NULL, ?, ?, 'staff', FALSE, 'pending')`,
      [fullName, email, hash],
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') throw error
    if (typeof error === 'object' && error && 'code' in error && error.code === 'ER_DUP_ENTRY') {
      fail('/staff/register', 'That email is already registered. Contact an administrator if you already applied.')
    }
    console.error('[staff-application] Application could not be saved', error instanceof Error ? error.message : 'unknown failure')
    fail('/staff/register', 'Unable to submit your application right now. Please try again later.')
  }
  redirect('/staff/register?submitted=true')
}

export async function reviewStaffApplication(formData: FormData) {
  const admin = await currentUser()
  if (!admin || admin.role !== 'admin') fail('/admin/login', 'Administrator access is required.')
  const id = Number(text(formData, 'userId', 16))
  const decision = text(formData, 'decision', 20)
  if (!Number.isSafeInteger(id) || id < 1 || !['approve', 'reject'].includes(decision)) fail('/admin', 'Choose a valid staff application and decision.')
  const approved = decision === 'approve'
  const [result] = await sqlPool().execute(
    `UPDATE users SET staff_approval_status = ?, is_active = ?
     WHERE id = ? AND role = 'staff' AND staff_approval_status = 'pending'`,
    [approved ? 'approved' : 'rejected', approved, id],
  )
  if (!('affectedRows' in result) || result.affectedRows !== 1) fail('/admin', 'That application is no longer pending.')
  redirect(`/admin?success=${approved ? 'Staff application approved.' : 'Staff application rejected.'}`)
}

export async function bootstrapFirstAdmin(formData: FormData) {
  const fullName = text(formData, 'fullName', 160)
  const email = text(formData, 'email', 254).toLowerCase()
  const rawSetupSecret = formData.get('setupSecret')
  const setupSecret = typeof rawSetupSecret === 'string' ? rawSetupSecret.slice(0, 256) : ''
  const password = passwordValue(formData)
  const confirmation = String(formData.get('passwordConfirmation') ?? '')
  const configuredSecret = process.env.ADMIN_SETUP_SECRET ?? ''

  if (configuredSecret.length < 32) fail('/admin/setup', 'Administrator setup is not configured. Add a 32-character ADMIN_SETUP_SECRET to the hosted environment.')
  const suppliedHash = createHash('sha256').update(setupSecret).digest()
  const configuredHash = createHash('sha256').update(configuredSecret).digest()
  if (!timingSafeEqual(suppliedHash, configuredHash)) fail('/admin/setup', 'The setup key is incorrect.')
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('/admin/setup', 'Enter your name and a valid email address.')
  if (password.length < 12 || password.length > 128) fail('/admin/setup', 'Password must be 12–128 characters.')
  if (password !== confirmation) fail('/admin/setup', 'Passwords do not match.')

  const passwordHash = await bcrypt.hash(password, 12)
  try {
    await sqlTransaction(async (connection) => {
      const [claimResult] = await connection.execute(
        `INSERT INTO schema_migrations (version) VALUES ('admin-bootstrap-complete')
         ON DUPLICATE KEY UPDATE version = VALUES(version)`,
      )
      if (!('affectedRows' in claimResult) || claimResult.affectedRows !== 1) throw new Error('ADMIN_SETUP_CLOSED')
      const [adminRows] = await connection.execute("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
      if ((adminRows as unknown[]).length) throw new Error('ADMIN_ALREADY_EXISTS')
      await connection.execute(
        `INSERT INTO users (full_name, registration_number, email, password_hash, role, is_active)
         VALUES (?, NULL, ?, ?, 'admin', TRUE)`,
        [fullName, email, passwordHash],
      )
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') throw error
    if (error instanceof Error && error.message === 'ADMIN_SETUP_CLOSED') fail('/admin/setup', 'Administrator setup has already been used.')
    if (error instanceof Error && error.message === 'ADMIN_ALREADY_EXISTS') fail('/admin/setup', 'An administrator account already exists. Sign in instead.')
    if (typeof error === 'object' && error && 'code' in error && error.code === 'ER_DUP_ENTRY') fail('/admin/setup', 'That email is already registered.')
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'UNKNOWN'
    console.error('[admin-bootstrap] Initial admin setup failed', { code })
    if (['ER_ACCESS_DENIED_ERROR', 'ER_TABLEACCESS_DENIED_ERROR'].includes(code)) {
      fail('/admin/setup', 'The TiDB app user lacks permission to read/write users and schema_migrations. Update its database grants.')
    }
    if (['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR', 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD'].includes(code)) {
      fail('/admin/setup', 'The database schema is incomplete. Rerun migrations 001 and 002 in TiDB Cloud SQL Editor.')
    }
    fail('/admin/setup', `Admin setup failed with database error ${code}. Check Vercel Function logs for the request.`)
  }
  redirect('/admin/login?created=true')
}
