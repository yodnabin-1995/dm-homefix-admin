import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, CalendarCheck } from 'lucide-react'
import { bookingApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime } from '../lib/utils'

interface Booking {
  id: string; customerId: string; technicianId?: string;
  serviceCategoryId: string; preferredSchedule: string;
  status: string; amount?: number; address?: string;
}

const statuses = ['ALL', 'PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']

export default function BookingsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const { data: bookings = [], isLoading } = useQuery<Booking[]>({
    queryKey: ['admin-bookings-list'],
    queryFn: () => bookingApi.get('/bookings').then(r => r.data),
  })

  const filtered = bookings.filter(b => {
    const matchSearch = `${b.customerId} ${b.serviceCategoryId} ${b.id}`.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || b.status === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total',       value: bookings.length,                                               cls: 'bg-primary-50 text-primary-700' },
          { label: 'Pending',     value: bookings.filter(b => b.status === 'PENDING').length,           cls: 'bg-yellow-50 text-yellow-700'  },
          { label: 'In Progress', value: bookings.filter(b => b.status === 'IN_PROGRESS').length,       cls: 'bg-purple-50 text-purple-700'  },
          { label: 'Completed',   value: bookings.filter(b => b.status === 'COMPLETED').length,         cls: 'bg-green-50 text-green-700'    },
        ].map(s => (
          <div key={s.label} className={`card ${s.cls} p-4`}>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-sm font-medium mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by customer ID or service…" className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none bg-white">
          {statuses.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Status' : s.replace('_', ' ')}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading bookings…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['ID', 'Customer', 'Service', 'Scheduled', 'Amount', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(b => (
                  <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-xs font-mono text-gray-500">{b.id.slice(0, 8)}…</td>
                    <td className="px-4 py-3 font-medium text-gray-800 text-xs font-mono">{b.customerId.slice(0, 8)}…</td>
                    <td className="px-4 py-3 text-gray-600">{b.serviceCategoryId}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDateTime(b.preferredSchedule)}</td>
                    <td className="px-4 py-3 font-semibold text-gray-700">{b.amount ? `ETB ${b.amount}` : '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <CalendarCheck className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No bookings found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
