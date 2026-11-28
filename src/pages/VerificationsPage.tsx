import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, CheckCircle, XCircle, FileText, Shield } from 'lucide-react'
import { tvApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDate } from '../lib/utils'

interface Verification {
  id: string; technicianId: string; nationalIdUrl?: string;
  certificateUrl?: string; status: string; createdAt: string; note?: string;
}

export default function VerificationsPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const { data: verifications = [], isLoading } = useQuery<Verification[]>({
    queryKey: ['admin-verifications'],
    queryFn: () => tvApi.get('/verifications').then(r => r.data),
  })

  const approveMutation = useMutation({
    mutationFn: (id: string) => tvApi.patch(`/verifications/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-verifications'] }),
  })
  const rejectMutation = useMutation({
    mutationFn: (id: string) => tvApi.patch(`/verifications/${id}/reject`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-verifications'] }),
  })

  const filtered = verifications.filter(v => {
    const matchSearch = v.technicianId.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || v.status === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-yellow-50 text-yellow-700 p-4"><p className="text-2xl font-bold">{verifications.filter(v => v.status === 'PENDING').length}</p><p className="text-sm font-medium mt-0.5">Pending</p></div>
        <div className="card bg-green-50 text-green-700 p-4"><p className="text-2xl font-bold">{verifications.filter(v => v.status === 'VERIFIED').length}</p><p className="text-sm font-medium mt-0.5">Verified</p></div>
        <div className="card bg-red-50 text-red-700 p-4"><p className="text-2xl font-bold">{verifications.filter(v => v.status === 'REJECTED').length}</p><p className="text-sm font-medium mt-0.5">Rejected</p></div>
      </div>

      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by technician ID…" className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none bg-white">
          {['ALL','PENDING','VERIFIED','REJECTED'].map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Status' : s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading verifications…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['ID', 'Technician', 'National ID Doc', 'Certificate', 'Submitted', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(v => (
                  <tr key={v.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{v.id.slice(0, 8)}…</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">{v.technicianId.slice(0, 8)}…</td>
                    <td className="px-4 py-3">
                      {v.nationalIdUrl ? (
                        <a href={v.nationalIdUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary-600 text-xs font-medium hover:underline">
                          <FileText className="w-3.5 h-3.5" /> View
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {v.certificateUrl ? (
                        <a href={v.certificateUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary-600 text-xs font-medium hover:underline">
                          <FileText className="w-3.5 h-3.5" /> View
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(v.createdAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status={v.status} /></td>
                    <td className="px-4 py-3">
                      {v.status === 'PENDING' && (
                        <div className="flex items-center gap-1">
                          <button onClick={() => approveMutation.mutate(v.id)} title="Approve" className="p-1.5 hover:bg-green-50 rounded-lg text-green-500">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button onClick={() => rejectMutation.mutate(v.id)} title="Reject" className="p-1.5 hover:bg-red-50 rounded-lg text-red-500">
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Shield className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No verification requests found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
