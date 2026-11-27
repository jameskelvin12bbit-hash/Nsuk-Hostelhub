export function StatusBadge({ status }: { status: string }) {
  const normalised = status.toLowerCase().replaceAll('-', '_')
  const positive = ['approved', 'allocated', 'resolved', 'closed'].includes(normalised)
  const negative = ['declined', 'cancelled', 'rejected'].includes(normalised)
  const active = ['in_progress', 'processing'].includes(normalised)
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${positive ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : negative ? 'border-red-200 bg-red-50 text-red-800' : active ? 'border-sky-200 bg-sky-50 text-sky-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {normalised.replaceAll('_', ' ')}
    </span>
  )
}
