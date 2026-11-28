import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, Star, Trash2, Eye, MessageSquare } from 'lucide-react'
import { reviewApi } from '../lib/api'
import { formatDate } from '../lib/utils'

interface Review {
  id: string; customerId?: string; technicianId?: string;
  rating: number; comment?: string; createdAt: string; status?: string;
}

function Stars({ n }: { n: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= n ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />
      ))}
    </div>
  )
}

export default function ReviewsPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')

  const { data: reviews = [], isLoading } = useQuery<Review[]>({
    queryKey: ['admin-reviews'],
    queryFn: () => reviewApi.get('/reviews').then(r => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => reviewApi.delete(`/reviews/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-reviews'] }),
  })

  const filtered = reviews.filter(r =>
    `${r.customerId ?? ''} ${r.technicianId ?? ''} ${r.comment ?? ''}`.toLowerCase().includes(search.toLowerCase())
  )

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : '—'

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-primary-50 text-primary-700 p-4"><p className="text-2xl font-bold">{reviews.length}</p><p className="text-sm font-medium mt-0.5">Total Reviews</p></div>
        <div className="card bg-yellow-50 text-yellow-700 p-4"><p className="text-2xl font-bold">{avgRating}</p><p className="text-sm font-medium mt-0.5">Average Rating</p></div>
        <div className="card bg-red-50 text-red-700 p-4"><p className="text-2xl font-bold">{reviews.filter(r => r.status === 'FLAGGED').length}</p><p className="text-sm font-medium mt-0.5">Flagged</p></div>
      </div>

      <div className="card flex gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search reviews…" className="bg-transparent text-sm outline-none flex-1" />
        </div>
      </div>

      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading reviews…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>{['Customer', 'Technician', 'Rating', 'Comment', 'Date', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(r => (
                  <tr key={r.id} className={`hover:bg-gray-50 transition-colors ${r.status === 'FLAGGED' ? 'bg-red-50/40' : ''}`}>
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">{r.customerId ? r.customerId.slice(0, 8) + '…' : '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{r.technicianId ? r.technicianId.slice(0, 8) + '…' : '—'}</td>
                    <td className="px-4 py-3"><Stars n={r.rating} /></td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{r.comment ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500"><Eye className="w-4 h-4" /></button>
                        <button onClick={() => { if (confirm('Delete this review?')) deleteMutation.mutate(r.id) }} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No reviews found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
