import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, CheckCircle, XCircle, Eye, Star, Wrench } from 'lucide-react'
import { accountApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDate, initials } from '../lib/utils'

interface Technician {
  id: string; firstName: string; lastName: string; email: string;
  phone?: string; specialization?: string; rating?: number;
  totalJobs?: number; status: string; createdAt: string; avatarUrl?: string;
}

export default function TechniciansPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const { data: techs = [], isLoading } = useQuery<Technician[]>({
    queryKey: ['admin-technicians'],
    queryFn: () => accountApi.get('/admin/users?role=TECHNICIAN').then(r => r.data),
  })

  const approveMutation = useMutation({
    mutationFn: (id: string) => accountApi.patch(`/admin/users/${id}/activate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-technicians'] }),
  })
  const suspendMutation = useMutation({
    mutationFn: (id: string) => accountApi.patch(`/admin/users/${id}/suspend`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-technicians'] }),
  })

  const filtered = techs.filter(t => {
    const matchSearch = `${t.firstName} ${t.lastName} ${t.email} ${t.specialization ?? ''}`.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || t.status === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-primary-50 text-primary-700 p-4"><p className="text-2xl font-bold">{techs.length}</p><p className="text-sm font-medium mt-0.5">Total Technicians</p></div>
        <div className="card bg-green-50 text-green-700 p-4"><p className="text-2xl font-bold">{techs.filter(t => t.status === 'ACTIVE').length}</p><p className="text-sm font-medium mt-0.5">Active</p></div>
        <div className="card bg-red-50 text-red-700 p-4"><p className="text-2xl font-bold">{techs.filter(t => t.status === 'SUSPENDED').length}</p><p className="text-sm font-medium mt-0.5">Suspended</p></div>
      </div>

      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search technicians..." className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none bg-white">
          <option value="ALL">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading technicians…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Technician', 'Email', 'Specialization', 'Rating', 'Jobs', 'Status', 'Joined', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0 overflow-hidden">
                          {t.avatarUrl ? <img src={t.avatarUrl} className="w-9 h-9 rounded-full object-cover" alt="" /> : initials(t.firstName, t.lastName)}
                        </div>
                        <span className="font-medium text-gray-800">{t.firstName} {t.lastName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{t.email}</td>
                    <td className="px-4 py-3 text-gray-700">{t.specialization ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                        <span className="font-semibold text-gray-800">{t.rating ?? '—'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-medium">{t.totalJobs ?? 0}</td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(t.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button title="View" className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"><Eye className="w-4 h-4" /></button>
                        <button title="Approve" onClick={() => approveMutation.mutate(t.id)} className="p-1.5 hover:bg-green-50 rounded-lg text-green-500"><CheckCircle className="w-4 h-4" /></button>
                        <button title="Suspend" onClick={() => suspendMutation.mutate(t.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"><XCircle className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Wrench className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No technicians found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
