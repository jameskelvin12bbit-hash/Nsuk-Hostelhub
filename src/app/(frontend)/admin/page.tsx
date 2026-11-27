import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/AppShell'
import { sqlCurrentUser, sqlPool } from '@/lib/sql-db'
import { reviewStaffApplication } from '../actions'

export const dynamic = 'force-dynamic'

type Application = { id: number; full_name: string; email: string; created_at: string }

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const cookieStore = await cookies()
  const token = cookieStore.get('nsuk_session')?.value
  const request = new Request('https://localhost/', { headers: token ? { cookie: `nsuk_session=${encodeURIComponent(token)}` } : {} })
  const user = await sqlCurrentUser(request)
  if (!user || user.role !== 'admin') redirect('/admin/login')
  const { error, success } = await searchParams
  const [rows] = await sqlPool().execute(
    `SELECT id, full_name, email, created_at FROM users
     WHERE role = 'staff' AND staff_approval_status = 'pending'
     ORDER BY created_at ASC LIMIT 300`,
  )
  const applications = rows as Application[]
  return (
    <AppShell area="admin" user={{ fullName: user.full_name, role: user.role }}>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-800">Administrator</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Staff access</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">Review applications before granting access to the staff workspace.</p></div><span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950"><span className="size-1.5 rounded-full bg-amber-500" />{applications.length} awaiting review</span></div>
      {error && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {success && <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{success}</div>}
      <section className="mt-7 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,.025)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 px-5 py-5 sm:px-6">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800">Application review</p><h2 className="mt-1.5 text-xl font-semibold">Pending applications</h2><p className="mt-1 text-xs text-stone-500">Approve only people authorised to manage hostel reports.</p></div>
          <a href="/admin" className="rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">Refresh list</a>
        </div>
        {applications.length ? <div className="mt-5 space-y-4">
          <div className="divide-y divide-stone-100">
          {applications.map((application) => <article key={application.id} className="flex flex-wrap items-center justify-between gap-5 px-5 py-5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3.5"><div className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-900" aria-hidden="true">{application.full_name.slice(0, 1).toUpperCase()}</div><div className="min-w-0"><h3 className="truncate font-semibold">{application.full_name}</h3><p className="mt-1 truncate text-sm text-stone-600">{application.email}</p><p className="mt-1 text-[11px] text-stone-400">Applied {new Date(application.created_at).toLocaleString('en-NG')}</p></div></div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">Pending</span>
              <form action={reviewStaffApplication}><input type="hidden" name="userId" value={application.id} /><input type="hidden" name="decision" value="approve" /><button className="rounded-lg bg-emerald-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800">Approve access</button></form>
              <form action={reviewStaffApplication}><input type="hidden" name="userId" value={application.id} /><input type="hidden" name="decision" value="reject" /><button className="rounded-lg border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-50">Reject</button></form>
            </div>
          </article>)}
          </div>
        </div> : <p className="mt-5 rounded-xl bg-stone-50 p-5 text-sm text-stone-600">No staff applications are waiting for review.</p>}
      </section>
    </AppShell>
  )
}
