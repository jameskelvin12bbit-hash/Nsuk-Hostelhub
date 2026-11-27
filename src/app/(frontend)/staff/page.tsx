import { sqlCurrentUser, sqlPool } from '@/lib/sql-db'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/AppShell'

export const dynamic = 'force-dynamic'

export default async function StaffDashboard() {
  const cookieStore = await cookies()
  const token = cookieStore.get('nsuk_session')?.value
  const request = new Request('https://localhost/', { headers: token ? { cookie: `nsuk_session=${encodeURIComponent(token)}` } : {} })
  const user = await sqlCurrentUser(request)
  if (!user || user.role !== 'staff') redirect('/staff/login')
  const [rows] = await sqlPool().execute('SELECT status, COUNT(*) AS total FROM complaints GROUP BY status')
  const totals = rows as Array<{ status: string; total: number }>
  const count = (status: string) => Number(totals.find((item) => item.status === status)?.total ?? 0)
  const counts = [['Pending', count('pending')], ['In progress', count('in_progress')], ['Resolved', count('resolved')]]
  const [pendingRows] = await sqlPool().execute(
    `SELECT c.id, c.title, c.category, c.hostel_name, c.room_number, c.created_at,
            u.full_name AS student_name, u.registration_number
     FROM complaints c JOIN users u ON u.id = c.student_id
     WHERE c.status = 'pending'
     ORDER BY c.created_at ASC LIMIT 8`,
  )
  const pending = pendingRows as Array<{
    id: number
    title: string
    category: string
    hostel_name: string
    room_number: string | null
    created_at: string
    student_name: string
    registration_number: string | null
  }>
  return (
    <AppShell area="staff" user={{ fullName: user.full_name, role: user.role }}>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-800">Hostel management</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Complaint overview</h1><p className="mt-2 text-sm text-stone-600">Review reports and keep students informed as work progresses.</p></div><Link href="/staff/complaints?status=pending" className="inline-flex items-center rounded-xl bg-emerald-900 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800">Open pending queue <span aria-hidden="true" className="ml-2">→</span></Link></div>
      <section aria-label="Complaint status totals" className="mt-8 grid gap-3 sm:grid-cols-3">
        {counts.map(([label, value], index) => (
          <div key={label} className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,.025)] sm:p-6">
            <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-stone-600">{label}</p><p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p></div><span className={`grid size-9 place-items-center rounded-xl text-xs font-bold ${index === 0 ? 'bg-amber-100 text-amber-900' : index === 1 ? 'bg-sky-100 text-sky-900' : 'bg-emerald-50 text-emerald-900'}`} aria-hidden="true">0{index + 1}</span></div>
            <p className="mt-3 text-xs text-stone-400">{index === 0 ? 'Waiting for review' : index === 1 ? 'Currently being handled' : 'Marked complete'}</p>
          </div>
        ))}
      </section>
      <section className="mt-7 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,.025)]">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-100 px-5 py-5 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-800">Needs attention</p><h2 className="mt-1.5 text-xl font-semibold">Pending complaints</h2><p className="mt-1 text-xs text-stone-500">Oldest reports appear first</p></div><span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950">{count('pending')} pending</span></div>
        {pending.length ? (
          <div className="divide-y divide-stone-100">
            {pending.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition hover:bg-stone-50/70 sm:px-6"><div className="min-w-0"><h3 className="truncate font-semibold text-stone-900">{item.title}</h3><p className="mt-1 text-xs capitalize text-stone-600">{item.category.replaceAll('_', ' ')} <span aria-hidden="true">·</span> {item.hostel_name}{item.room_number ? ` · Room ${item.room_number}` : ''}</p><p className="mt-1.5 text-xs text-stone-400">{item.student_name}{item.registration_number ? ` · ${item.registration_number}` : ''} <span aria-hidden="true">·</span> {new Date(item.created_at).toLocaleString('en-NG')}</p></div><span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">Pending</span></article>)}
          </div>
        ) : (
          <div className="px-5 py-12 text-center sm:px-8"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-50 text-lg text-emerald-900" aria-hidden="true">✓</span><h3 className="mt-4 font-semibold">Queue is clear</h3><p className="mt-1 text-sm text-stone-500">There are no pending complaints right now.</p></div>
        )}
      </section>
      <p className="mt-4 text-xs text-stone-400">Complaint totals update when you refresh the workspace.</p>
    </AppShell>
  )
}
