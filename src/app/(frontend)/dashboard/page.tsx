import { sqlCurrentUser, sqlPool } from '@/lib/sql-db'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { AppShell } from '@/components/AppShell'
import { StatusBadge } from '@/components/StatusBadge'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('nsuk_session')?.value
  const request = new Request('https://localhost/', { headers: token ? { cookie: `nsuk_session=${encodeURIComponent(token)}` } : {} })
  const user = await sqlCurrentUser(request)
  if (!user || user.role !== 'student') redirect('/login')
  const [rows] = await sqlPool().execute(
    `SELECT id, title, category, hostel_name, room_number, status, staff_response, resolved_at, created_at
     FROM complaints WHERE student_id = ? ORDER BY created_at DESC LIMIT 10`,
    [user.id],
  )
  const [countRows] = await sqlPool().execute(
    `SELECT COUNT(*) AS total,
            SUM(status = 'pending') AS pending,
            SUM(status = 'resolved') AS resolved
     FROM complaints WHERE student_id = ?`,
    [user.id],
  )
  const [totals] = countRows as Array<{ total: number; pending: number | null; resolved: number | null }>
  const complaints = rows as Array<{ id: number; title: string; category: string; hostel_name: string; room_number: string | null; status: string; staff_response: string | null; resolved_at: string | null; created_at: string }>
  const reportCount = Number(totals?.total ?? 0)
  const pendingCount = Number(totals?.pending ?? 0)
  const resolvedCount = Number(totals?.resolved ?? 0)
  return (
    <AppShell user={{ fullName: user.full_name, role: user.role }}>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-800">Student dashboard</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Your hostel support</h1><p className="mt-2 text-sm text-stone-600">{user.registration_number} <span aria-hidden="true">·</span> {user.email}</p></div><Link href="/complaints/new" className="inline-flex items-center rounded-xl bg-emerald-900 px-4 py-3 text-sm font-bold text-white shadow-sm hover:-translate-y-0.5 hover:bg-emerald-800">Submit a complaint <span aria-hidden="true" className="ml-2">→</span></Link></div>
      <section aria-label="Complaint summary" className="mt-8 grid gap-3 sm:grid-cols-3">{[["Reports filed", reportCount, 'All time'], ["Awaiting action", pendingCount, 'Pending review'], ["Resolved", resolvedCount, 'Completed']].map(([label, value, caption], index) => <div key={label} className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,.025)] sm:p-6"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-stone-600">{label}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-stone-950">{value}</p></div><span className={`grid size-9 place-items-center rounded-xl text-xs font-bold ${index === 1 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-900'}`} aria-hidden="true">0{index + 1}</span></div><p className="mt-3 text-xs text-stone-400">{caption}</p></div>)}</section>
      <section className="mt-7 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,.025)]"><div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-100 px-5 py-5 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800">Your activity</p><h2 className="mt-1.5 text-xl font-semibold">Recent complaints</h2><p className="mt-1 text-xs text-stone-500">Your latest reports and management updates</p></div><Link href="/complaints" className="text-sm font-bold text-emerald-900 hover:text-emerald-700">View all <span aria-hidden="true">→</span></Link></div>{complaints.length ? <div className="divide-y divide-stone-100">{complaints.map((item) => <article key={item.id} className="px-5 py-4 transition hover:bg-stone-50/70 sm:px-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold text-stone-900">{item.title}</h3><p className="mt-1.5 text-xs text-stone-500">{item.category.replaceAll('_', ' ')} <span aria-hidden="true">·</span> {item.hostel_name}{item.room_number ? ` · Room ${item.room_number}` : ''} <span aria-hidden="true">·</span> {new Date(item.created_at).toLocaleDateString('en-NG')}</p></div><StatusBadge status={item.status} /></div>{item.staff_response && <div className="mt-3 rounded-lg border-l-2 border-emerald-500 bg-emerald-50/60 px-3 py-2.5"><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-900">Management update</p><p className="mt-1 text-sm leading-5 text-stone-700">{item.staff_response}</p></div>}</article>)}</div> : <div className="px-5 py-12 text-center sm:px-8"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-50 text-lg text-emerald-900" aria-hidden="true">+</span><h3 className="mt-4 font-semibold">Nothing reported yet</h3><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-stone-500">When you submit a hostel complaint, you’ll find its progress and updates here.</p><Link href="/complaints/new" className="mt-4 inline-flex rounded-lg px-3 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-50">Create your first report <span aria-hidden="true" className="ml-1">→</span></Link></div>}</section>
    </AppShell>
  )
}
