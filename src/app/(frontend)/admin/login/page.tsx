import Link from 'next/link'
import { AuthCard } from '@/components/AuthCard'
import { login } from '../../actions'

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <AuthCard eyebrow="Administrator portal" title="Administrator sign in" description="Review and approve staff access applications." error={error}>
      <form action={login} className="space-y-5">
        <input type="hidden" name="portal" value="admin" />
        <div><label htmlFor="email">Administrator email</label><input className="mt-2" id="email" name="email" type="email" autoComplete="username" required /></div>
        <div><label htmlFor="password">Password</label><input className="mt-2" id="password" name="password" type="password" autoComplete="current-password" required /></div>
        <button className="w-full rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white">Open admin dashboard</button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-600">Staff member? <Link href="/staff/login" className="font-bold text-emerald-800">Staff sign in</Link></p>
    </AuthCard>
  )
}
