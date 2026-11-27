import Link from 'next/link'
import { AuthCard } from '@/components/AuthCard'
import { registerStaffApplication } from '../../actions'

export default async function StaffRegisterPage({ searchParams }: { searchParams: Promise<{ error?: string; submitted?: string }> }) {
  const { error, submitted } = await searchParams
  return (
    <AuthCard eyebrow="Staff application" title="Apply for staff access" description="Create a staff account request. You can sign in after an administrator approves it." error={error}>
      {submitted ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900">
          Your application was submitted and is waiting for administrator approval. You will be able to sign in after it is approved.
        </div>
      ) : (
        <form action={registerStaffApplication} className="space-y-5">
          <div><label htmlFor="fullName">Full name</label><input className="mt-2" id="fullName" name="fullName" autoComplete="name" maxLength={160} required /></div>
          <div><label htmlFor="email">Work email address</label><input className="mt-2" id="email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
          <div><label htmlFor="password">Password</label><input className="mt-2" id="password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /><p className="mt-1.5 text-xs text-stone-500">Use 10–128 characters.</p></div>
          <div><label htmlFor="passwordConfirmation">Confirm password</label><input className="mt-2" id="passwordConfirmation" name="passwordConfirmation" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></div>
          <button className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white">Submit staff application</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-stone-600">Already approved? <Link href="/staff/login" className="font-bold text-emerald-800">Staff sign in</Link></p>
    </AuthCard>
  )
}
