import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus, Pencil, Trash2, X, Loader2, CheckCircle,
  Layers, Eye, EyeOff, Search,
} from 'lucide-react'
import { catalogApi } from '../lib/api'
import { formatDate } from '../lib/utils'
import toast from 'react-hot-toast'

interface Category {
  id: string
  nameEn: string
  nameAm: string
  descriptionEn?: string
  descriptionAm?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

const SERVICE_ICONS: Record<string, string> = {
  Plumbing: '🔧', Electrical: '⚡', Painting: '🎨', Carpentry: '🔨',
  Cleaning: '🧹', 'AC Repair': '❄️', 'Appliance Repair': '📺',
  Masonry: '🧱', Welding: '🔩', 'Home Repair': '🏠',
}

function CategoryModal({
  initial, onClose, onSave,
}: {
  initial?: Category | null
  onClose: () => void
  onSave: (data: Partial<Category>) => void
}) {
  const [form, setForm] = useState({
    nameEn:        initial?.nameEn        ?? '',
    nameAm:        initial?.nameAm        ?? '',
    descriptionEn: initial?.descriptionEn ?? '',
    descriptionAm: initial?.descriptionAm ?? '',
    isActive:      initial?.isActive      ?? true,
  })
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!form.nameEn.trim()) { toast.error('English name is required'); return }
    if (!form.nameAm.trim()) { toast.error('Amharic name is required'); return }
    setSaving(true)
    try { await onSave(form) } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10">
        {/* Header */}
        <div className="bg-primary-700 rounded-t-2xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-white" />
            <h2 className="text-white font-bold text-lg">
              {initial ? 'Edit Service Category' : 'Add Service Category'}
            </h2>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* English */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Name (English) <span className="text-red-500">*</span>
              </label>
              <input className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="e.g. Plumbing"
                value={form.nameEn} onChange={e => setForm(f => ({ ...f, nameEn: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Name (Amharic) <span className="text-red-500">*</span>
              </label>
              <input className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="e.g. ቧንቧ ሥራ"
                value={form.nameAm} onChange={e => setForm(f => ({ ...f, nameAm: e.target.value }))} />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Description (English)</label>
            <textarea rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="Short description of this service..."
              value={form.descriptionEn} onChange={e => setForm(f => ({ ...f, descriptionEn: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Description (Amharic)</label>
            <textarea rows={2} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="አጭር ማብራሪያ..."
              value={form.descriptionAm} onChange={e => setForm(f => ({ ...f, descriptionAm: e.target.value }))} />
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div>
              <p className="text-sm font-semibold text-gray-700">Active</p>
              <p className="text-xs text-gray-400">Inactive categories won't appear to customers</p>
            </div>
            <button
              onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))}
              className={`relative w-11 h-6 rounded-full transition-colors ${form.isActive ? 'bg-primary-600' : 'bg-gray-300'}`}>
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isActive ? 'left-6' : 'left-1'}`} />
            </button>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 btn-secondary py-2.5">Cancel</button>
            <button onClick={handleSave} disabled={saving}
              className="flex-1 btn-primary py-2.5 disabled:opacity-50">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {initial ? 'Save Changes' : 'Add Category'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ServiceCatalogPage() {
  const qc = useQueryClient()
  const [search, setSearch]     = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]   = useState<Category | null>(null)

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['admin-catalog'],
    queryFn: () => catalogApi.get('/catalog/admin').then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: Partial<Category>) => catalogApi.post('/catalog', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-catalog'] }); toast.success('Category created!'); setShowModal(false) },
    onError: () => toast.error('Failed to create category'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Category> }) => catalogApi.patch(`/catalog/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-catalog'] }); toast.success('Category updated!'); setEditing(null) },
    onError: () => toast.error('Failed to update category'),
  })

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      isActive
        ? catalogApi.patch(`/catalog/${id}`, { isActive: false })
        : catalogApi.patch(`/catalog/${id}`, { isActive: true }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-catalog'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => catalogApi.delete(`/catalog/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-catalog'] }); toast.success('Category deactivated') },
    onError: () => toast.error('Failed to deactivate'),
  })

  const filtered = categories.filter(c =>
    `${c.nameEn} ${c.nameAm} ${c.descriptionEn ?? ''}`.toLowerCase().includes(search.toLowerCase())
  )

  const active   = categories.filter(c => c.isActive).length
  const inactive = categories.filter(c => !c.isActive).length

  return (
    <div className="space-y-5">

      {/* Modals */}
      {showModal && (
        <CategoryModal
          initial={null}
          onClose={() => setShowModal(false)}
          onSave={data => createMutation.mutateAsync(data)}
        />
      )}
      {editing && (
        <CategoryModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={data => updateMutation.mutateAsync({ id: editing.id, data })}
        />
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-primary-50 text-primary-700 p-4">
          <p className="text-2xl font-bold">{categories.length}</p>
          <p className="text-sm font-medium mt-0.5">Total Categories</p>
        </div>
        <div className="card bg-green-50 text-green-700 p-4">
          <p className="text-2xl font-bold">{active}</p>
          <p className="text-sm font-medium mt-0.5">Active</p>
        </div>
        <div className="card bg-gray-50 text-gray-600 p-4">
          <p className="text-2xl font-bold">{inactive}</p>
          <p className="text-sm font-medium mt-0.5">Inactive</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search categories…"
            className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="card h-32 animate-pulse bg-gray-100" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <Layers className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="font-medium">No categories found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(cat => (
            <div key={cat.id} className={`card hover:shadow-md transition-shadow ${!cat.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  {/* Icon */}
                  <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                    {SERVICE_ICONS[cat.nameEn] ?? '🔧'}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">{cat.nameEn}</h3>
                    <p className="text-xs text-gray-400">{cat.nameAm}</p>
                  </div>
                </div>
                {/* Status badge */}
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  cat.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {cat.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              {cat.descriptionEn && (
                <p className="text-xs text-gray-500 mb-3 line-clamp-2">{cat.descriptionEn}</p>
              )}

              <p className="text-xs text-gray-300 mb-3">Updated {formatDate(cat.updatedAt)}</p>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                <button onClick={() => setEditing(cat)}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-primary-600 py-1.5 hover:bg-primary-50 rounded-lg transition-colors">
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => toggleActiveMutation.mutate({ id: cat.id, isActive: cat.isActive })}
                  disabled={toggleActiveMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-orange-600 py-1.5 hover:bg-orange-50 rounded-lg transition-colors">
                  {cat.isActive
                    ? <><EyeOff className="w-3.5 h-3.5" /> Deactivate</>
                    : <><Eye className="w-3.5 h-3.5" /> Activate</>}
                </button>
                <button
                  onClick={() => { if (confirm(`Delete "${cat.nameEn}"?`)) deleteMutation.mutate(cat.id) }}
                  disabled={deleteMutation.isPending}
                  className="flex items-center justify-center p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Info */}
      <div className="card bg-blue-50 border border-blue-100 p-4">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-800 space-y-1">
            <p className="font-semibold">About Service Categories</p>
            <p>Active categories appear on the customer booking page, services page, and technician filter. Inactive categories are hidden from customers but preserved in historical bookings.</p>
            <p>Categories support both English and Amharic. The language shown to users depends on their language preference setting.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
