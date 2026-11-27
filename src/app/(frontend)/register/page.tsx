import Link from 'next/link'
import { registerStudent } from '../actions'
import { AuthCard } from '@/components/AuthCard'

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <AuthCard eyebrow="Student registration" title="Create your account" description="Create a student account using your NSUK registration details. Staff access applications use the separate staff portal and require administrator approval." error={error}>
      <form action={registerStudent} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><label htmlFor="fullName">Full name</label><input className="mt-2" id="fullName" name="fullName" autoComplete="name" maxLength={160} required /></div>
        <div><label htmlFor="registrationNumber">Student registration number</label><input className="mt-2 uppercase" id="registrationNumber" name="registrationNumber" autoComplete="off" maxLength={80} required /></div>
        <div><label htmlFor="email">Email address</label><input className="mt-2" id="email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
        <div className="sm:col-span-2"><label htmlFor="password">Password</label><input className="mt-2" id="password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /><p className="mt-1.5 text-xs text-stone-500">Use 10–128 characters.</p></div>
        <div className="sm:col-span-2"><label htmlFor="passwordConfirmation">Confirm password</label><input className="mt-2" id="passwordConfirmation" name="passwordConfirmation" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></div>
        <button className="rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-900 sm:col-span-2">Create student account</button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-600">Already registered? <Link href="/login" className="font-bold text-emerald-800">Sign in</Link></p>
    </AuthCard>
  )
}
