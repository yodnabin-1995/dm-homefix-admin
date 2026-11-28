const map: Record<string, string> = {
  PENDING:    'bg-yellow-100 text-yellow-700',
  CONFIRMED:  'bg-blue-100 text-blue-700',
  IN_PROGRESS:'bg-purple-100 text-purple-700',
  COMPLETED:  'bg-green-100 text-green-700',
  CANCELLED:  'bg-red-100 text-red-700',
  ACTIVE:     'bg-green-100 text-green-700',
  INACTIVE:   'bg-gray-100 text-gray-600',
  VERIFIED:   'bg-green-100 text-green-700',
  REJECTED:   'bg-red-100 text-red-700',
  SUSPENDED:  'bg-orange-100 text-orange-700',
  PAID:       'bg-green-100 text-green-700',
  FAILED:     'bg-red-100 text-red-700',
  REFUNDED:   'bg-purple-100 text-purple-700',
}

export default function StatusBadge({ status }: { status: string }) {
  const cls = map[status] ?? 'bg-gray-100 text-gray-600'
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}
