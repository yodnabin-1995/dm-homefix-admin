import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Search, CheckCircle, XCircle, FileText, Shield,
  Loader2, Eye, Phone, MapPin, Clock,
  AlertCircle, CheckSquare, Square, X,
} from 'lucide-react'
import { tvApi, accountApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDate, initials } from '../lib/utils'

// ── Document viewer — streams via tv-service proxy (no presign signature issues) ──
function DocViewLink({ objectKey, label }: { objectKey: string; label: string }) {
  function open() {
    const token = localStorage.getItem('admin_token') ?? ''
    const streamUrl = `http://localhost:3002/api/v1/verification/documents/stream?key=${encodeURIComponent(objectKey)}&token=${encodeURIComponent(token)}`
    window.open(streamUrl, '_blank')
  }
  return (
    <button onClick={open}
      className="flex items-center gap-1.5 text-primary-600 text-sm font-medium hover:underline py-1">
      <FileText className="w-4 h-4" />
      {label}
    </button>
  )
}
const PresignedDocLink = DocViewLink

// ── Types ─────────────────────────────────────────────────────────────────────
interface Verification {
  id: string; technicianId: string; status: string;
  bio?: string; experienceYears?: number; serviceCategories?: string[];
  serviceArea?: string; phoneNumber?: string;
  nationalIdUrl?: string; nationalIdFrontUrl?: string; nationalIdBackUrl?: string;
  certificateUrl?: string; profilePhotoUrl?: string;
  adminNotes?: string; rejectionReason?: string;
  submittedAt?: string; reviewedAt?: string; createdAt: string;
  decisions?: { id: string; decision: string; reason?: string; createdAt: string }[];
}
interface Account {
  id: string; firstName: string; lastName: string; email: string;
  avatarUrl?: string; status: string; phone?: string;
}

const STATUS_FILTERS = ['ALL','PENDING_REVIEW','RESUBMITTED','APPROVED','REJECTED','INFORMATION_REQUESTED']

const CHECKLIST_ITEMS = [
  'Identity confirmed — face photo matches the National ID',
  'Certificate is genuine and not expired',
  'Certificate matches the services selected',
  'Phone number was verified by calling the technician',
  'No duplicate account found in the system',
  'Service area is within the Debre Markos zone',
]

// ── Detail / Review Modal ─────────────────────────────────────────────────────
function ReviewModal({
  v, tech, onClose, onApprove, onReject, onRequestInfo, isPending,
}: {
  v: Verification
  tech?: Account
  onClose: () => void
  onApprove: (notes: string) => void
  onReject: (reason: string) => void
  onRequestInfo: (reason: string) => void
  isPending: boolean
}) {
  const [checked, setChecked] = useState<boolean[]>(Array(CHECKLIST_ITEMS.length).fill(false))
  const [notes, setNotes]     = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  const allChecked = checked.every(Boolean)
  // Admin can review: pending, resubmitted, OR information_requested (admin can change decision)
  const canReview = ['PENDING_REVIEW', 'RESUBMITTED', 'INFORMATION_REQUESTED'].includes(v.status)
  // Checklist required only for first-time PENDING_REVIEW; skip for resubmissions
  const checklistRequired = v.status === 'PENDING_REVIEW'

  function toggle(i: number) {
    setChecked(prev => { const n = [...prev]; n[i] = !n[i]; return n })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-4 z-10">

        {/* Header */}
        <div className="bg-primary-700 rounded-t-2xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-white" />
            <h2 className="text-white font-bold text-lg">Verification Review</h2>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={v.status} />
            <button onClick={onClose} className="text-white/70 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">

          {/* Technician identity */}
          <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-2xl">
            {tech?.avatarUrl
              ? <img src={tech.avatarUrl} className="w-16 h-16 rounded-2xl object-cover flex-shrink-0" alt="" />
              : <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xl flex-shrink-0">
                  {tech ? initials(tech.firstName, tech.lastName) : '?'}
                </div>
            }
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-gray-900 text-lg">
                {tech ? `${tech.firstName} ${tech.lastName}` : `Technician ${v.technicianId.slice(0,8)}…`}
              </h3>
              <div className="flex flex-wrap gap-3 mt-1 text-sm text-gray-500">
                {tech?.email && <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5" />{tech.email}</span>}
                {v.phoneNumber && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{v.phoneNumber}</span>}
                {v.serviceArea && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{v.serviceArea}</span>}
                {v.experienceYears != null && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{v.experienceYears} yrs experience</span>}
              </div>
              {v.serviceCategories && v.serviceCategories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {v.serviceCategories.map(c => (
                    <span key={c} className="px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full text-xs font-medium">{c}</span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bio */}
          {v.bio && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Professional Bio</p>
              <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-xl p-4">{v.bio}</p>
            </div>
          )}

          {/* Documents */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Submitted Documents</p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'National ID — Front', url: v.nationalIdFrontUrl ?? v.nationalIdUrl, required: true  },
                { label: 'National ID — Back',  url: v.nationalIdBackUrl,                    required: true  },
                { label: 'Trade Certificate',   url: v.certificateUrl,                       required: true  },
                { label: 'Face / Profile Photo',url: v.profilePhotoUrl,                      required: false },
              ].map(doc => (
                <div key={doc.label} className={`p-4 rounded-xl border-2 text-center ${
                  doc.url ? 'border-primary-200 bg-primary-50' : 'border-gray-200 bg-gray-50'
                }`}>
                  <FileText className={`w-8 h-8 mx-auto mb-2 ${doc.url ? 'text-primary-500' : 'text-gray-300'}`} />
                  <p className="text-xs font-semibold text-gray-700 mb-1">{doc.label}</p>
                  {doc.url
                    ? <PresignedDocLink objectKey={doc.url} label="View Document" />
                    : <p className="text-xs text-red-400">{doc.required ? 'Not submitted' : 'Not provided'}</p>
                  }
                </div>
              ))}
            </div>
          </div>

          {/* Admin checklist — only shown for first PENDING_REVIEW */}
          {canReview && checklistRequired && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Admin Verification Checklist
                <span className="ml-2 text-primary-600">({checked.filter(Boolean).length}/{CHECKLIST_ITEMS.length} confirmed)</span>
              </p>
              <div className="space-y-2">
                {CHECKLIST_ITEMS.map((item, i) => (
                  <button key={i} type="button" onClick={() => toggle(i)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${
                      checked[i] ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200 hover:bg-gray-100'
                    }`}>
                    {checked[i]
                      ? <CheckSquare className="w-5 h-5 text-green-600 flex-shrink-0" />
                      : <Square className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    }
                    <span className={`text-sm ${checked[i] ? 'text-green-800 font-medium' : 'text-gray-600'}`}>{item}</span>
                  </button>
                ))}
              </div>
              {!allChecked && checklistRequired && (
                <p className="text-xs text-orange-600 mt-2 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Tick all 6 items to enable Approve
                </p>
              )}
            </div>
          )}

          {/* Admin notes */}
          {canReview && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                {v.status === 'INFORMATION_REQUESTED' ? 'Update Message to Technician (optional)' : 'Admin Notes (optional)'}
              </p>
              <textarea rows={3} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                placeholder={v.status === 'INFORMATION_REQUESTED'
                  ? 'Update the message sent to the technician, or leave blank to keep existing…'
                  : 'Internal notes — shown to technician only if you use Request More Info…'}
                value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          )}

          {/* Reject reason (shown when rejecting) */}
          {rejecting && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-sm font-semibold text-red-800 mb-2">Rejection Reason (shown to technician) *</p>
              <textarea rows={3} className="w-full border border-red-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-400 resize-none bg-white"
                placeholder="e.g. Certificate is expired. National ID photo is blurry and unreadable."
                value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
            </div>
          )}

          {/* Decision history */}
          {v.decisions && v.decisions.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Review History</p>
              <div className="space-y-2">
                {v.decisions.map(d => (
                  <div key={d.id} className={`p-3 rounded-xl text-xs ${
                    d.decision === 'APPROVED' ? 'bg-green-50 text-green-800' :
                    d.decision === 'REJECTED' ? 'bg-red-50 text-red-800' :
                    'bg-orange-50 text-orange-800'
                  }`}>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-bold">{d.decision.replace(/_/g,' ')}</span>
                      <span className="opacity-60">{formatDate(d.createdAt)}</span>
                    </div>
                    {d.reason && <p className="opacity-80">{d.reason}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          {canReview && (
            <div className="flex gap-3 pt-2 border-t border-gray-100">
              {/* Approve */}
              <button
                disabled={(!allChecked && checklistRequired) || isPending || rejecting}
                onClick={() => onApprove(notes)}
                className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Approve & Activate
              </button>

              {/* Request info */}
              <button
                disabled={isPending || rejecting}
                onClick={() => onRequestInfo(notes || 'Please provide additional information.')}
                className="flex-1 flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-40">
                Request More Info
              </button>

              {/* Reject */}
              {!rejecting ? (
                <button
                  disabled={isPending}
                  onClick={() => setRejecting(true)}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-40">
                  <XCircle className="w-4 h-4" /> Reject
                </button>
              ) : (
                <div className="flex-1 flex gap-2">
                  <button onClick={() => setRejecting(false)} className="flex-1 btn-secondary py-3">Cancel</button>
                  <button
                    disabled={!rejectReason.trim() || isPending}
                    onClick={() => onReject(rejectReason)}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl disabled:opacity-40 transition-colors">
                    {isPending ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Confirm Reject'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Already reviewed — show summary */}
          {!canReview && (
            <div className={`p-4 rounded-xl flex items-center gap-3 ${
              v.status === 'APPROVED' ? 'bg-green-50 border border-green-200' :
              v.status === 'REJECTED' ? 'bg-red-50 border border-red-200' :
              'bg-gray-50 border border-gray-200'
            }`}>
              {v.status === 'APPROVED'
                ? <CheckCircle className="w-5 h-5 text-green-600" />
                : v.status === 'REJECTED'
                  ? <XCircle className="w-5 h-5 text-red-500" />
                  : <Shield className="w-5 h-5 text-gray-500" />
              }
              <div>
                <p className="font-semibold text-sm">
                  {v.status === 'APPROVED' ? 'Application approved — technician is active'
                    : v.status === 'REJECTED' ? 'Application rejected'
                    : v.status.replace(/_/g,' ')}
                </p>
                {v.rejectionReason && <p className="text-xs text-red-600 mt-0.5">{v.rejectionReason}</p>}
                {v.reviewedAt && <p className="text-xs text-gray-400 mt-0.5">Reviewed {formatDate(v.reviewedAt)}</p>}
              </div>
              <button onClick={onClose} className="ml-auto btn-secondary text-sm py-2 px-4">Close</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function VerificationsPage() {
  const qc = useQueryClient()
  const [search, setSearch]           = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedId, setSelectedId]   = useState<string | null>(null)

  const { data: verifications = [], isLoading } = useQuery<Verification[]>({
    queryKey: ['admin-verifications'],
    queryFn: () => tvApi.get('/verification/applications/all').then(r => r.data),
  })

  const technicianIds = [...new Set(verifications.map(v => v.technicianId))]
  const { data: technicians = [] } = useQuery<Account[]>({
    queryKey: ['admin-tech-accounts', technicianIds.join(',')],
    queryFn: async () => {
      if (technicianIds.length === 0) return []
      const { data } = await accountApi.get('/admin/users')
      return (data as Account[]).filter(u => technicianIds.includes(u.id))
    },
    enabled: technicianIds.length > 0,
  })
  const techMap = new Map(technicians.map(t => [t.id, t]))

  const approveMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) =>
      tvApi.post(`/verification/applications/${id}/review`, { decision: 'APPROVED', reason: notes || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-verifications'] })
      setSelectedId(null)
      toast.success('✅ Application approved — technician is now active!')
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to approve'),
  })
  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      tvApi.post(`/verification/applications/${id}/review`, { decision: 'REJECTED', reason }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-verifications'] })
      setSelectedId(null)
      toast.success('Application rejected.')
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to reject'),
  })
  const requestInfoMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      tvApi.post(`/verification/applications/${id}/review`, { decision: 'INFORMATION_REQUESTED', reason }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-verifications'] })
      setSelectedId(null)
      toast.success('Information request sent to technician.')
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to send request'),
  })

  const isPending = approveMutation.isPending || rejectMutation.isPending || requestInfoMutation.isPending

  const filtered = verifications.filter(v => {
    const tech = techMap.get(v.technicianId)
    const matchSearch = `${tech?.firstName ?? ''} ${tech?.lastName ?? ''} ${tech?.email ?? ''} ${v.technicianId}`
      .toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || v.status === statusFilter
    return matchSearch && matchStatus
  })

  const selectedVerification = verifications.find(v => v.id === selectedId)

  const pending  = verifications.filter(v => v.status === 'PENDING_REVIEW' || v.status === 'RESUBMITTED').length
  const approved = verifications.filter(v => v.status === 'APPROVED').length
  const rejected = verifications.filter(v => v.status === 'REJECTED').length

  return (
    <div className="space-y-5">

      {/* Detail/Review modal */}
      {selectedVerification && (
        <ReviewModal
          v={selectedVerification}
          tech={techMap.get(selectedVerification.technicianId)}
          onClose={() => setSelectedId(null)}
          onApprove={notes => approveMutation.mutate({ id: selectedVerification.id, notes })}
          onReject={reason => rejectMutation.mutate({ id: selectedVerification.id, reason })}
          onRequestInfo={reason => requestInfoMutation.mutate({ id: selectedVerification.id, reason })}
          isPending={isPending}
        />
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-yellow-50 text-yellow-700 p-4">
          <p className="text-2xl font-bold">{pending}</p>
          <p className="text-sm font-medium mt-0.5">Pending Review</p>
        </div>
        <div className="card bg-green-50 text-green-700 p-4">
          <p className="text-2xl font-bold">{approved}</p>
          <p className="text-sm font-medium mt-0.5">Approved</p>
        </div>
        <div className="card bg-red-50 text-red-700 p-4">
          <p className="text-2xl font-bold">{rejected}</p>
          <p className="text-sm font-medium mt-0.5">Rejected</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by technician name or email…"
            className="bg-transparent text-sm outline-none flex-1" />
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
            <p className="text-xs mt-1">Technicians submit applications from their dashboard</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Technician', 'Service', 'Exp.', 'Documents', 'Submitted', 'Status', 'Action'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(v => {
                  const tech = techMap.get(v.technicianId)
                  const canReview = v.status === 'PENDING_REVIEW' || v.status === 'RESUBMITTED'
                  const hasAllDocs = !!(v.nationalIdFrontUrl ?? v.nationalIdUrl) && !!v.nationalIdBackUrl && !!v.certificateUrl
                  return (
                    <tr key={v.id}
                      onClick={() => setSelectedId(v.id)}
                      className="hover:bg-primary-50/40 transition-colors cursor-pointer">

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {tech?.avatarUrl
                            ? <img src={tech.avatarUrl} className="w-9 h-9 rounded-full object-cover" alt="" />
                            : <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs flex-shrink-0">
                                {tech ? initials(tech.firstName, tech.lastName) : '?'}
                              </div>
                          }
                          <div>
                            <p className="font-medium text-gray-800">
                              {tech ? `${tech.firstName} ${tech.lastName}` : v.technicianId.slice(0, 8) + '…'}
                            </p>
                            <p className="text-xs text-gray-400">{tech?.email ?? v.serviceArea ?? ''}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-gray-600 text-xs max-w-[110px] truncate">
                        {v.serviceCategories?.join(', ') ?? '—'}
                      </td>

                      <td className="px-4 py-3 text-gray-600 text-xs">
                        {v.experienceYears != null ? `${v.experienceYears} yrs` : '—'}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${(v.nationalIdFrontUrl ?? v.nationalIdUrl) ? 'bg-green-500' : 'bg-red-300'}`} title="National ID Front" />
                          <div className={`w-2 h-2 rounded-full ${v.nationalIdBackUrl ? 'bg-green-500' : 'bg-red-300'}`} title="National ID Back" />
                          <div className={`w-2 h-2 rounded-full ${v.certificateUrl ? 'bg-green-500' : 'bg-red-300'}`} title="Certificate" />
                          <div className={`w-2 h-2 rounded-full ${v.profilePhotoUrl ? 'bg-green-500' : 'bg-gray-300'}`} title="Photo" />
                          <span className="text-xs text-gray-400 ml-1">{hasAllDocs ? 'Complete' : 'Incomplete'}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {v.submittedAt ? formatDate(v.submittedAt) : formatDate(v.createdAt)}
                      </td>

                      <td className="px-4 py-3"><StatusBadge status={v.status} /></td>

                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedId(v.id)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            canReview
                              ? 'bg-primary-600 hover:bg-primary-700 text-white'
                              : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                          }`}>
                          <Eye className="w-3.5 h-3.5" />
                          {canReview ? 'Review' : 'View'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* How-to info card */}
      <div className="card bg-blue-50 border border-blue-100 p-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-800 space-y-1">
            <p className="font-semibold">How the verification process works</p>
            <p>1. Technician registers → verifies OTP → status becomes <strong>PENDING_ADMIN_REVIEW</strong></p>
            <p>2. Technician fills the 4-step verification form and submits → status becomes <strong>PENDING_REVIEW</strong></p>
            <p>3. Admin reviews documents here → ticks the 6-item checklist → clicks <strong>Approve</strong></p>
            <p>4. On approval → technician account becomes <strong>ACTIVE</strong> and can receive bookings</p>
          </div>
        </div>
      </div>
    </div>
  )
}
