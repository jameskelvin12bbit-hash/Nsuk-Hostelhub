import bcrypt from 'bcryptjs'
import { sqlPool } from '../src/lib/sql-db'

const [fullNameArg, emailArg] = process.argv.slice(2)
const fullName = fullNameArg?.trim().slice(0, 160)
const email = emailArg?.trim().toLowerCase()
const expectedSecret = process.env.STAFF_SETUP_SECRET

if (!expectedSecret) {
  console.error('Denied: configure STAFF_SETUP_SECRET in the authorized setup environment.')
  process.exit(1)
}
if (!fullName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: pnpm create:staff "Name" staff@example.edu')
  process.exit(1)
}

async function readHidden(prompt: string): Promise<string> {
  const input = process.stdin
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new Error('Run this setup command in an interactive terminal so secrets are not passed as command arguments.')
  }
  return new Promise((resolve, reject) => {
    let value = ''
    const cleanup = () => {
      input.setRawMode(false)
      input.pause()
      input.off('data', onData)
      process.stdout.write('\n')
    }
    const onData = (buffer: Buffer) => {
      for (const char of buffer.toString('utf8')) {
        if (char === '\u0003') {
          cleanup()
          reject(new Error('Cancelled.'))
          return
        }
        if (char === '\r' || char === '\n') {
          cleanup()
          resolve(value)
          return
        }
        if (char === '\u007f' || char === '\b') {
          value = value.slice(0, -1)
          process.stdout.write('\b \b')
          continue
        }
        if (char >= ' ') {
          value += char
          process.stdout.write('*')
        }
      }
    }
    process.stdout.write(prompt)
    input.setRawMode(true)
    input.resume()
    input.on('data', onData)
  })
}

const pool = sqlPool()
try {
  const setupSecret = await readHidden('Setup secret: ')
  if (setupSecret !== expectedSecret) throw new Error('Denied: setup secret did not match.')
  const password = await readHidden('New staff password (12+ characters): ')
  if (password.length < 12 || password.length > 128) throw new Error('Password must be 12–128 characters.')
  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [email])
  if ((existing as unknown[]).length) {
    console.error('That email already exists. This script does not change existing accounts.')
    process.exitCode = 1
  } else {
    const passwordHash = await bcrypt.hash(password, 12)
    await pool.execute(
      `INSERT INTO users (full_name, registration_number, email, password_hash, role, is_active, staff_approval_status)
       VALUES (?, NULL, ?, ?, 'staff', TRUE, 'approved')`,
      [fullName, email, passwordHash],
    )
    console.log(`Authorized staff account created for ${email}.`)
  }
} finally {
  await pool.end()
}
