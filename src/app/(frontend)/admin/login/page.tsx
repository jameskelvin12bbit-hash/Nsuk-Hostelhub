import Link from 'next/link'
import { AuthCard } from '@/components/AuthCard'
import { login } from '../../actions'

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string; created?: string }> }) {
  const { error, created } = await searchParams
  return (
    <AuthCard eyebrow="Administrator portal" title="Administrator sign in" description="Review and approve staff access applications." error={error}>
      <form action={login} className="space-y-5">
        <input type="hidden" name="portal" value="admin" />
        <div><label htmlFor="email">Administrator email</label><input className="mt-2" id="email" name="email" type="email" autoComplete="username" required /></div>
        <div><label htmlFor="password">Password</label><input className="mt-2" id="password" name="password" type="password" autoComplete="current-password" required /></div>
        <button className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white">Open admin dashboard</button>
      </form>
      {created && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">Administrator account created. Sign in with your new credentials.</p>}
      <p className="mt-4 text-center text-sm text-stone-600">First administrator? <Link href="/admin/setup" className="font-bold text-emerald-800">Set up the admin account</Link></p>
      <p className="mt-6 text-center text-sm text-stone-600">Staff member? <Link href="/staff/login" className="font-bold text-emerald-800">Staff sign in</Link></p>
    </AuthCard>
  )
}
