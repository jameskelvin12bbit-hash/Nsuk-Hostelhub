import Link from 'next/link'
import { Brand } from './Brand'

export function PublicHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
        <Brand />
        <nav className="flex items-center gap-2 text-sm font-medium text-emerald-50 sm:gap-6">
          <Link href="/staff/login" className="hidden text-xs hover:text-white sm:inline sm:text-sm">Staff portal</Link>
          <Link href="/login" className="rounded-xl border border-white/30 px-3 py-2 text-xs hover:bg-white/10 sm:px-4 sm:py-2.5 sm:text-sm">Student sign in</Link>
        </nav>
      </div>
    </header>
  )
}
