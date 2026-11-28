import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Briefcase } from 'lucide-react'
import { jobApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime } from '../lib/utils'

interface Job {
  id: string; bookingId?: string; technicianId?: string; customerId?: string;
  serviceType?: string; startedAt?: string; completedAt?: string;
  status: string; finalAmount?: number;
}

export default function JobsPage() {
  const [search, setSearch] = useState('')

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['admin-jobs'],
    queryFn: () => jobApi.get('/jobs').then(r => r.data),
  })

  const filtered = jobs.filter(j =>
    `${j.id} ${j.technicianId ?? ''} ${j.customerId ?? ''} ${j.serviceType ?? ''}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-primary-50 text-primary-700 p-4"><p className="text-2xl font-bold">{jobs.length}</p><p className="text-sm font-medium mt-0.5">Total Jobs</p></div>
        <div className="card bg-purple-50 text-purple-700 p-4"><p className="text-2xl font-bold">{jobs.filter(j => j.status === 'IN_PROGRESS').length}</p><p className="text-sm font-medium mt-0.5">In Progress</p></div>
        <div className="card bg-green-50 text-green-700 p-4"><p className="text-2xl font-bold">{jobs.filter(j => j.status === 'COMPLETED').length}</p><p className="text-sm font-medium mt-0.5">Completed</p></div>
      </div>

      <div className="card flex gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search jobs…" className="bg-transparent text-sm outline-none flex-1" />
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading jobs…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['Job ID', 'Booking', 'Technician', 'Customer', 'Service', 'Started', 'Completed', 'Amount', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(j => (
                  <tr key={j.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{j.id.slice(0, 8)}…</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{j.bookingId ? j.bookingId.slice(0, 8) + '…' : '—'}</td>
                    <td className="px-4 py-3 text-gray-700 text-xs">{j.technicianId ? j.technicianId.slice(0, 8) + '…' : '—'}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{j.customerId ? j.customerId.slice(0, 8) + '…' : '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{j.serviceType ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{j.startedAt ? formatDateTime(j.startedAt) : '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{j.completedAt ? formatDateTime(j.completedAt) : '—'}</td>
                    <td className="px-4 py-3 font-semibold text-gray-700">{j.finalAmount ? `ETB ${j.finalAmount}` : '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Briefcase className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No jobs found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
