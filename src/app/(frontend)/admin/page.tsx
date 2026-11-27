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
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Administrator</p>
      <h1 className="mt-2 text-3xl font-semibold">Staff access approvals</h1>
      <p className="mt-3 text-sm text-stone-600">Review staff applications. Approved staff can sign in; rejected applications stay inactive.</p>
      {error && <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {success && <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{success}</div>}
      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <div><h2 className="text-xl font-semibold">Pending applications</h2><p className="mt-1 text-sm text-stone-500">{applications.length} awaiting review</p></div>
          <a href="/admin" className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold">Refresh</a>
        </div>
        {applications.length ? <div className="mt-5 space-y-4">
          {applications.map((application) => <article key={application.id} className="rounded-xl border border-stone-200 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><h3 className="font-semibold">{application.full_name}</h3><p className="mt-1 text-sm text-stone-600">{application.email}</p><p className="mt-1 text-xs text-stone-500">Applied {new Date(application.created_at).toLocaleString('en-NG')}</p></div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">Pending approval</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-3 border-t border-stone-100 pt-4">
              <form action={reviewStaffApplication}><input type="hidden" name="userId" value={application.id} /><input type="hidden" name="decision" value="approve" /><button className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white">Approve staff access</button></form>
              <form action={reviewStaffApplication}><input type="hidden" name="userId" value={application.id} /><input type="hidden" name="decision" value="reject" /><button className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-800">Reject application</button></form>
            </div>
          </article>)}
        </div> : <p className="mt-5 rounded-xl bg-stone-50 p-5 text-sm text-stone-600">No staff applications are waiting for review.</p>}
      </section>
    </AppShell>
  )
}
