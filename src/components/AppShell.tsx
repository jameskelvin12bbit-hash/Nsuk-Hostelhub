import Link from 'next/link'
import type { ReactNode } from 'react'
import { logout } from '@/app/(frontend)/actions'
import { Brand } from './Brand'

const studentLinks = [
  ['/dashboard', 'Overview'],
  ['/complaints/new', 'Submit complaint'],
  ['/complaints', 'My complaints'],
  ['/profile', 'Profile'],
] as const
const adminLinks = [['/admin', 'Staff approvals']] as const

export function AppShell({
  children,
  user,
  area = 'student',
}: {
  children: ReactNode
  user: { fullName?: string | null; role?: string | null }
  area?: 'student' | 'staff' | 'admin'
}) {
  const links =
    area === 'staff'
      ? ([['/staff', 'Staff overview'], ['/staff/complaints', 'Assigned complaints']] as const)
      : area === 'admin' ? adminLinks : studentLinks
  return (
    <div className="min-h-screen bg-stone-50 md:grid md:grid-cols-[260px_1fr]">
      <aside className="bg-emerald-950 px-5 py-6 text-white md:min-h-screen">
        <Brand />
        <nav className="mt-8 flex gap-2 overflow-x-auto md:flex-col">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-emerald-100 hover:bg-white/10 hover:text-white">
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 border-t border-white/10 pt-5 md:mt-20">
          <p className="truncate text-sm font-semibold">{user.fullName}</p>
          <p className="mt-1 text-xs capitalize text-emerald-300">{user.role}</p>
          <form action={logout} className="mt-4">
            <button className="text-xs font-semibold text-amber-300 hover:text-amber-200">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 md:px-10 lg:px-14">{children}</main>
    </div>
  )
}
