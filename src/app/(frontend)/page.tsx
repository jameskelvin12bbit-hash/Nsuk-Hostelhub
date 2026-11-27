import Link from 'next/link'
import { PublicHeader } from '@/components/PublicHeader'

const steps = [
  ['01', 'Create your account', 'Sign up with your NSUK registration details.'],
  ['02', 'Tell us what happened', 'Choose a category and include the hostel location.'],
  ['03', 'Follow the response', 'Check your dashboard as staff review and update the report.'],
]

export default function HomePage() {
  return (
    <main className="overflow-hidden bg-[#f7f8f5]">
      <section className="relative isolate min-h-[660px] overflow-hidden bg-[#063c30] text-white lg:min-h-[710px]">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-70 [background-image:radial-gradient(ellipse_at_78%_28%,rgba(216,180,86,.18),transparent_34%),radial-gradient(ellipse_at_16%_88%,rgba(16,185,129,.18),transparent_34%)]" />
        <div className="pointer-events-none absolute -right-44 top-28 -z-10 size-[520px] rounded-full border border-white/[0.07] lg:size-[700px]" />
        <div className="pointer-events-none absolute -right-20 top-52 -z-10 size-[330px] rounded-full border border-white/[0.08] lg:size-[510px]" />
        <PublicHeader />
        <div className="mx-auto grid min-h-[660px] max-w-7xl items-center gap-14 px-5 pb-16 pt-28 sm:px-8 lg:min-h-[710px] lg:grid-cols-[1.08fr_.92fr] lg:gap-20 lg:px-10 lg:pt-24">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100/20 bg-white/[0.06] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-emerald-100">
              <span className="size-1.5 rounded-full bg-amber-300" /> Nasarawa State University, Keffi
            </div>
            <h1 className="mt-7 text-[2.8rem] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-[4.25rem]">A better way to resolve hostel issues.</h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-emerald-50/80 sm:text-lg sm:leading-8">Report a problem, follow its progress, and get clear updates from the people responsible for your hostel.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/register" className="rounded-xl bg-amber-300 px-5 py-3.5 text-sm font-bold text-emerald-950 shadow-lg shadow-black/10 hover:-translate-y-0.5 hover:bg-amber-200">Get started as a student <span aria-hidden="true" className="ml-2">→</span></Link>
              <Link href="/login" className="rounded-xl border border-white/25 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/10">Sign in</Link>
            </div>
            <div className="mt-9 flex items-center gap-3 text-xs text-emerald-100/70">
              <span className="grid size-7 place-items-center rounded-full border border-white/15 text-[10px] font-bold text-amber-200">i</span>
              Private reports are visible only to you and authorised university personnel.
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[460px]">
            <div className="absolute -inset-5 rounded-[2rem] border border-white/[0.08]" />
            <div className="relative rounded-[1.6rem] border border-white/15 bg-[#f8faf7] p-5 text-stone-950 shadow-[0_28px_100px_rgba(0,0,0,.3)] sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-5">
                <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800">Hostel support</p><h2 className="mt-2 text-xl font-semibold tracking-tight">A clear process, start to finish.</h2></div>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-lg text-amber-900" aria-hidden="true">✓</span>
              </div>
              <ol className="mt-5 space-y-1">
                {steps.map(([number, title, copy], index) => (
                  <li key={number} className="relative flex gap-4 py-3.5">
                    {index < steps.length - 1 && <span className="absolute left-[15px] top-11 h-8 w-px bg-stone-200" />}
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-900 text-[10px] font-bold text-white">{number}</span>
                    <div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs leading-5 text-stone-500">{copy}</p></div>
                  </li>
                ))}
              </ol>
              <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/80 p-4">
                <p className="text-xs font-bold text-emerald-950">Need help right away?</p>
                <p className="mt-1 text-xs leading-5 text-emerald-900/75">If someone is in immediate danger, contact campus security first.</p>
              </div>
            </div>
            <p className="mt-4 text-center text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-100/55">Student Affairs Division · NSUK</p>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-200/50 to-transparent" />
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-xl"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-800">Made for hostel support</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">From first report to final update.</h2></div>
          <p className="max-w-sm text-sm leading-6 text-stone-600">A single place for students and authorised staff to keep hostel maintenance issues visible and moving.</p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {[
            ['01', 'Report with context', 'Share the issue, category, and exact hostel location so it can be directed properly.'],
            ['02', 'Track every change', 'See whether your report is pending, in progress, or resolved from your account.'],
            ['03', 'Get a clear response', 'Read updates from hostel management and keep the resolution details in one place.'],
          ].map(([number, title, copy]) => (
            <article key={number} className="group rounded-2xl border border-stone-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,.025)] transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg sm:p-7">
              <p className="text-xs font-bold tracking-[0.16em] text-amber-700">{number}</p><h3 className="mt-5 text-lg font-semibold text-stone-950">{title}</h3><p className="mt-2 text-sm leading-6 text-stone-600">{copy}</p>
            </article>
          ))}
        </div>
        <footer className="mt-14 flex flex-col gap-3 border-t border-stone-200 pt-6 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© Nasarawa State University, Keffi · Student Affairs Division</p>
          <div className="flex gap-5"><Link href="/staff/login" className="font-semibold text-emerald-900 hover:text-emerald-700">Staff portal</Link><Link href="/admin/login" className="font-semibold text-emerald-900 hover:text-emerald-700">Administrator access</Link></div>
        </footer>
      </section>
    </main>
  )
}
