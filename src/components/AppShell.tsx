import Link from 'next/link'
import type { ReactNode } from 'react'
import { logout } from '@/app/(frontend)/actions'
import { Brand } from './Brand'

const studentLinks = [
  ['/dashboard', 'Overview', '01'],
  ['/complaints/new', 'Submit a complaint', '02'],
  ['/complaints', 'My complaints', '03'],
  ['/profile', 'My profile', '04'],
] as const
const staffLinks = [
  ['/staff', 'Overview', '01'],
  ['/staff/complaints', 'Complaint queue', '02'],
] as const
const adminLinks = [['/admin', 'Staff approvals', '01']] as const

const areaLabels = {
  student: 'Student portal',
  staff: 'Staff workspace',
  admin: 'Administration',
} as const

export function AppShell({
  children,
  user,
  area = 'student',
}: {
  children: ReactNode
  user: { fullName?: string | null; role?: string | null }
  area?: 'student' | 'staff' | 'admin'
}) {
  const links = area === 'staff' ? staffLinks : area === 'admin' ? adminLinks : studentLinks
  const firstName = user.fullName?.trim().split(/\s+/)[0] || 'there'

  return (
    <div className="min-h-screen bg-[#f5f7f4] text-stone-950 md:grid md:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="relative z-10 flex flex-col bg-[#063c30] px-5 pb-5 pt-6 text-white md:sticky md:top-0 md:h-screen md:px-6 md:py-7">
        <Brand />
        <div className="mt-9 hidden border-t border-white/10 pt-5 md:block">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">Workspace</p>
          <p className="mt-2 text-sm font-semibold text-white">{areaLabels[area]}</p>
        </div>
        <nav aria-label={`${areaLabels[area]} navigation`} className="mt-6 flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
          {links.map(([href, label, number]) => (
            <Link key={href} href={href} className="group flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-emerald-50/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300">
              <span className="grid size-7 place-items-center rounded-lg border border-white/10 text-[10px] font-bold text-emerald-200 group-hover:border-white/20 group-hover:bg-white/10">{number}</span>
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden rounded-2xl border border-white/10 bg-white/[0.06] p-4 md:block">
          <p className="text-xs font-semibold text-white">Need urgent help?</p>
          <p className="mt-1.5 text-xs leading-5 text-emerald-100/70">For immediate danger, contact campus security before submitting a report.</p>
        </div>
        <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-5 md:mt-4">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-300 text-sm font-bold text-emerald-950" aria-hidden="true">{firstName.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.fullName}</p>
            <p className="mt-0.5 text-xs capitalize text-emerald-200/70">{user.role}</p>
          </div>
          <form action={logout}>
            <button className="rounded-lg px-2 py-2 text-xs font-semibold text-amber-200 hover:bg-white/10 hover:text-white">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-4 pb-12 pt-6 sm:px-6 md:px-9 md:pt-8 xl:px-12">
        <header className="mb-8 flex items-center justify-between border-b border-stone-200/80 pb-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800">{areaLabels[area]}</p>
            <p className="mt-1 text-sm text-stone-500">Welcome back, <span className="font-semibold text-stone-800">{firstName}</span></p>
          </div>
          <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 sm:inline-flex">
            <span className="size-1.5 rounded-full bg-emerald-500" /> Secure portal
          </span>
        </header>
        <div className="mx-auto w-full max-w-[1440px]">{children}</div>
      </main>
    </div>
  )
}
