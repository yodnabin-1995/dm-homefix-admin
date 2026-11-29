import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, CheckCircle, XCircle, FileText, Shield, MessageSquare, Loader2 } from 'lucide-react'
import { tvApi, accountApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDate, initials } from '../lib/utils'

/** Fetches a pre-signed URL on click then opens the document */
function PresignedDocLink({ objectKey, label }: { objectKey: string; label: string }) {
  const [loading, setLoading] = useState(false)

  async function open() {
    setLoading(true)
    try {
      const { data } = await tvApi.post('/verification/documents/presign', { objectKey })
      window.open(data.url, '_blank')
    } catch { alert('Could not open document') }
    finally { setLoading(false) }
  }

  return (
    <button onClick={open} disabled={loading}
      className="flex items-center gap-1 text-primary-600 text-xs hover:underline disabled:opacity-50">
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileText className="w-3 h-3" />}
      {label}
    </button>
  )
}

interface Verification {
  id: string
  technicianId: string
  status: string
  bio?: string
  experienceYears?: number
  serviceCategories?: string[]
  serviceArea?: string
  phoneNumber?: string
  nationalIdUrl?: string
  certificateUrl?: string
  profilePhotoUrl?: string
  adminNotes?: string
  rejectionReason?: string
  submittedAt?: string
  createdAt: string
  decisions?: { id: string; decision: string; reason?: string; createdAt: string }[]
}

interface Account {
  id: string; firstName: string; lastName: string; email: string; avatarUrl?: string; status: string;
}

const STATUS_FILTERS = ['ALL', 'PENDING_REVIEW', 'RESUBMITTED', 'APPROVED', 'REJECTED', 'INFORMATION_REQUESTED']

export default function VerificationsPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const { data: verifications = [], isLoading } = useQuery<Verification[]>({
    queryKey: ['admin-verifications'],
    queryFn: () => tvApi.get('/verification/applications/all').then(r => r.data),
  })

  // Once we have verifications, fetch the matching accounts by their IDs
  const technicianIds = [...new Set(verifications.map(v => v.technicianId))]

  const { data: technicians = [] } = useQuery<Account[]>({
    queryKey: ['admin-tech-accounts', technicianIds.join(',')],
    queryFn: async () => {
      if (technicianIds.length === 0) return []
      // Fetch all users and filter by matching IDs
      const { data } = await accountApi.get('/admin/users')
      return data.filter((u: Account) => technicianIds.includes(u.id))
    },
    enabled: technicianIds.length > 0,
  })

  // Build a map technicianId → account for display
  const techMap = new Map(technicians.map(t => [t.id, t]))

  const approveMutation = useMutation({
    mutationFn: (id: string) => tvApi.post(`/verification/applications/${id}/review`, { decision: 'APPROVED' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-verifications'] }),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      tvApi.post(`/verification/applications/${id}/review`, { decision: 'REJECTED', reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-verifications'] }); setRejectId(null); setRejectReason('') },
  })

  const requestInfoMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      tvApi.post(`/verification/applications/${id}/review`, { decision: 'INFORMATION_REQUESTED', reason }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-verifications'] }),
  })

  const filtered = verifications.filter(v => {
    const tech = techMap.get(v.technicianId)
    const matchSearch = `${tech?.firstName ?? ''} ${tech?.lastName ?? ''} ${tech?.email ?? ''} ${v.technicianId}`
      .toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || v.status === statusFilter
    return matchSearch && matchStatus
  })

  const pending   = verifications.filter(v => v.status === 'PENDING_REVIEW' || v.status === 'RESUBMITTED').length
  const approved  = verifications.filter(v => v.status === 'APPROVED').length
  const rejected  = verifications.filter(v => v.status === 'REJECTED').length

  return (
    <div className="space-y-5">

      {/* Reject modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setRejectId(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 z-10">
            <h2 className="font-bold text-gray-900 text-lg mb-4">Reject Application</h2>
            <p className="text-sm text-gray-600 mb-3">Provide a reason so the technician knows what to fix:</p>
            <textarea rows={4} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-400 resize-none"
              placeholder="e.g. Certificate is expired. National ID photo is blurry."
              value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setRejectId(null)} className="flex-1 btn-secondary py-2.5">Cancel</button>
              <button disabled={!rejectReason.trim() || rejectMutation.isPending}
                onClick={() => rejectMutation.mutate({ id: rejectId, reason: rejectReason })}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 rounded-xl transition-colors disabled:opacity-50">
                {rejectMutation.isPending ? 'Rejecting…' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-yellow-50 text-yellow-700 p-4"><p className="text-2xl font-bold">{pending}</p><p className="text-sm font-medium mt-0.5">Pending Review</p></div>
        <div className="card bg-green-50 text-green-700 p-4"><p className="text-2xl font-bold">{approved}</p><p className="text-sm font-medium mt-0.5">Approved</p></div>
        <div className="card bg-red-50 text-red-700 p-4"><p className="text-2xl font-bold">{rejected}</p><p className="text-sm font-medium mt-0.5">Rejected</p></div>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by technician name or email…" className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none bg-white">
          {STATUS_FILTERS.map(s => (
            <option key={s} value={s}>{s === 'ALL' ? 'All Status' : s.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading verification applications…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Shield className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="font-medium">No verification applications found</p>
            <p className="text-xs mt-1">Technicians submit applications from their dashboard verification page</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['Technician', 'Service', 'Experience', 'Documents', 'Submitted', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(v => {
                  const tech = techMap.get(v.technicianId)
                  const canReview = v.status === 'PENDING_REVIEW' || v.status === 'RESUBMITTED'
                  return (
                    <tr key={v.id} className="hover:bg-gray-50 transition-colors">

                      {/* Technician */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {tech?.avatarUrl
                            ? <img src={tech.avatarUrl} className="w-9 h-9 rounded-full object-cover" alt="" />
                            : <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">
                                {tech ? initials(tech.firstName, tech.lastName) : <span className="text-gray-400 text-xs">?</span>}
                              </div>
                          }
                          <div>
                            <p className="font-medium text-gray-800">
                              {tech
                                ? `${tech.firstName} ${tech.lastName}`
                                : <span className="font-mono text-xs text-gray-500">{v.technicianId.slice(0, 8)}…</span>
                              }
                            </p>
                            <p className="text-xs text-gray-400">
                              {tech?.email ?? v.serviceArea ?? ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Service categories */}
                      <td className="px-4 py-3 text-gray-600 text-xs max-w-[120px]">
                        {v.serviceCategories?.join(', ') ?? '—'}
                      </td>

                      {/* Experience */}
                      <td className="px-4 py-3 text-gray-600 text-xs">
                        {v.experienceYears != null ? `${v.experienceYears} yrs` : '—'}
                      </td>

                      {/* Documents */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          {v.nationalIdUrl
                            ? <PresignedDocLink objectKey={v.nationalIdUrl} label="National ID" />
                            : <span className="text-xs text-gray-300">No National ID</span>}
                          {v.certificateUrl
                            ? <PresignedDocLink objectKey={v.certificateUrl} label="Certificate" />
                            : <span className="text-xs text-gray-300">No Certificate</span>}
                          {v.profilePhotoUrl
                            ? <PresignedDocLink objectKey={v.profilePhotoUrl} label="Photo" />
                            : null}
                        </div>
                      </td>

                      {/* Submitted */}
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {v.submittedAt ? formatDate(v.submittedAt) : formatDate(v.createdAt)}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3"><StatusBadge status={v.status} /></td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        {canReview ? (
                          <div className="flex items-center gap-1">
                            <button title="Approve"
                              onClick={() => approveMutation.mutate(v.id)}
                              disabled={approveMutation.isPending}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg text-xs font-semibold transition-colors">
                              <CheckCircle className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button title="Reject"
                              onClick={() => { setRejectId(v.id); setRejectReason('') }}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-semibold transition-colors">
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                            <button title="Request more info"
                              onClick={() => { const r = prompt('What information do you need?'); if (r) requestInfoMutation.mutate({ id: v.id, reason: r }) }}
                              className="p-1.5 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg transition-colors">
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">
                            {v.status === 'APPROVED' ? 'Verified' : v.status === 'REJECTED' ? 'Rejected' : '—'}
                          </span>
                        )}
                        {/* Show rejection reason */}
                        {v.rejectionReason && (
                          <p className="text-xs text-red-500 mt-1 max-w-[160px] truncate" title={v.rejectionReason}>
                            {v.rejectionReason}
                          </p>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
