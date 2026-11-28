import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, CreditCard } from 'lucide-react'
import { paymentApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime, currency } from '../lib/utils'

interface Payment {
  id: string; bookingId?: string; customerId?: string; technicianId?: string;
  amount: number; method?: string; status: string; createdAt: string;
}

export default function PaymentsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const { data: payments = [], isLoading } = useQuery<Payment[]>({
    queryKey: ['admin-payments-list'],
    queryFn: () => paymentApi.get('/payments').then(r => r.data),
  })

  const filtered = payments.filter(p => {
    const matchSearch = `${p.customerId ?? ''} ${p.id}`.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalRevenue = payments.filter(p => p.status === 'PAID').reduce((s, p) => s + (p.amount ?? 0), 0)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card bg-green-50 text-green-700 p-4"><p className="text-2xl font-bold">{currency(totalRevenue)}</p><p className="text-sm font-medium mt-0.5">Total Collected</p></div>
        <div className="card bg-primary-50 text-primary-700 p-4"><p className="text-2xl font-bold">{payments.length}</p><p className="text-sm font-medium mt-0.5">Transactions</p></div>
        <div className="card bg-yellow-50 text-yellow-700 p-4"><p className="text-2xl font-bold">{payments.filter(p => p.status === 'PENDING').length}</p><p className="text-sm font-medium mt-0.5">Pending</p></div>
        <div className="card bg-red-50 text-red-700 p-4"><p className="text-2xl font-bold">{payments.filter(p => p.status === 'FAILED').length}</p><p className="text-sm font-medium mt-0.5">Failed</p></div>
      </div>

      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search payments…" className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none bg-white">
          {['ALL','PAID','PENDING','FAILED','REFUNDED'].map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Status' : s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading payments…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['Payment ID', 'Booking', 'Customer', 'Amount', 'Method', 'Date', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.id.slice(0, 8)}…</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.bookingId ? p.bookingId.slice(0, 8) + '…' : '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-700">{p.customerId ? p.customerId.slice(0, 8) + '…' : '—'}</td>
                    <td className="px-4 py-3 font-bold text-gray-800">{p.amount ? currency(p.amount) : '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{p.method ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{formatDateTime(p.createdAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <CreditCard className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No payments found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
