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
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Hostel management</p>
      <h1 className="mt-2 text-3xl font-semibold">Complaint dashboard</h1>
      <p className="mt-3 text-sm text-stone-600">Live complaint totals from the MySQL database.</p>
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {counts.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-stone-200 bg-white p-6">
            <p className="text-sm text-stone-500">{label}</p>
            <p className="mt-3 text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </section>
      <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800">Needs attention</p>
            <h2 className="mt-2 text-xl font-semibold">Pending complaints</h2>
          </div>
          <Link href="/staff/complaints?status=pending" className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white">
            View pending queue ({count('pending')})
          </Link>
        </div>
        {pending.length ? (
          <div className="mt-5 divide-y divide-amber-200">
            {pending.map((item) => (
              <article key={item.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm capitalize text-stone-700">
                      {item.category.replaceAll('_', ' ')} · {item.hostel_name}{item.room_number ? ` · Room ${item.room_number}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-stone-600">
                      {item.student_name}{item.registration_number ? ` · ${item.registration_number}` : ''} · {new Date(item.created_at).toLocaleString('en-NG')}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">Pending</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-white/70 p-4 text-sm text-stone-600">There are no pending complaints right now.</p>
        )}
      </section>
      <Link href="/staff/complaints" className="mt-8 inline-block rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white">
        Open complaint queue
      </Link>
    </AppShell>
  )
}
