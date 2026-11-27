import Link from 'next/link'
import { AuthCard } from '@/components/AuthCard'
import { sqlPool } from '@/lib/sql-db'
import { bootstrapFirstAdmin } from '../../actions'

export const dynamic = 'force-dynamic'

export default async function AdminSetupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  let available = false
  let setupMessage = ''
  if (!process.env.ADMIN_SETUP_SECRET || process.env.ADMIN_SETUP_SECRET.length < 32) {
    setupMessage = 'Administrator setup is not enabled. Add a 32-character ADMIN_SETUP_SECRET to the Vercel Production environment and redeploy.'
  } else try {
    const [adminRows] = await sqlPool().execute("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    const [claimRows] = await sqlPool().execute("SELECT version FROM schema_migrations WHERE version = 'admin-bootstrap-complete' LIMIT 1")
    available = (adminRows as unknown[]).length === 0 && (claimRows as unknown[]).length === 0
    if (!available) setupMessage = 'An administrator is already set up. Sign in to manage staff applications.'
  } catch {
    setupMessage = 'The hosted database is unavailable or its migrations are incomplete. Apply migrations 001 and 002, then check the TiDB connection settings.'
  }

  return (
    <AuthCard eyebrow="One-time administrator setup" title="Create the first administrator" description="Use the setup key saved in your hosting environment. This page closes after an administrator is created." error={error}>
      {available ? (
        <form action={bootstrapFirstAdmin} className="space-y-5">
          <div><label htmlFor="setupSecret">Administrator setup key</label><input className="mt-2" id="setupSecret" name="setupSecret" type="password" autoComplete="off" minLength={32} maxLength={256} required /></div>
          <div><label htmlFor="fullName">Full name</label><input className="mt-2" id="fullName" name="fullName" autoComplete="name" maxLength={160} required /></div>
          <div><label htmlFor="email">Administrator email</label><input className="mt-2" id="email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
          <div><label htmlFor="password">Password</label><input className="mt-2" id="password" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /><p className="mt-1.5 text-xs text-stone-500">Use 12–128 characters.</p></div>
          <div><label htmlFor="passwordConfirmation">Confirm password</label><input className="mt-2" id="passwordConfirmation" name="passwordConfirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></div>
          <button className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white">Create administrator account</button>
        </form>
      ) : (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">{setupMessage}</div>
      )}
      <p className="mt-6 text-center text-sm text-stone-600"><Link href="/admin/login" className="font-bold text-emerald-800">Administrator sign in</Link></p>
    </AuthCard>
  )
}
