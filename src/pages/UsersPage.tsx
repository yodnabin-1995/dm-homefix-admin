import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, UserCheck, UserX, Trash2, Eye, Users, X, Mail, Phone, Calendar, Shield } from 'lucide-react'
import { accountApi } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { formatDate, initials } from '../lib/utils'

interface User {
  id: string; firstName: string; lastName: string; email: string;
  phone?: string; role: string; status: string; createdAt: string;
  updatedAt?: string; avatarUrl?: string;
  isEmailVerified?: boolean; isPhoneVerified?: boolean;
  serviceLocation?: string; preferredLanguage?: string;
}

function UserModal({ user, onClose }: { user: User; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10">
        {/* Header */}
        <div className="bg-primary-700 rounded-t-2xl px-6 py-5 flex items-center justify-between">
          <h2 className="text-white font-bold text-lg">User Details</h2>
          <button onClick={onClose} className="text-white/70 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Avatar + name */}
        <div className="flex flex-col items-center pt-6 pb-4 px-6 border-b border-gray-100">
          <div className="w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-2xl overflow-hidden mb-3 ring-4 ring-primary-50">
            {user.avatarUrl
              ? <img src={user.avatarUrl} className="w-20 h-20 rounded-full object-cover" alt="" />
              : initials(user.firstName, user.lastName)
            }
          </div>
          <h3 className="text-xl font-bold text-gray-900">{user.firstName} {user.lastName}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
              user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
              user.role === 'TECHNICIAN' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
            }`}>{user.role}</span>
            <StatusBadge status={user.status} />
          </div>
        </div>

        {/* Details */}
        <div className="px-6 py-5 space-y-4">
          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
              <Mail className="w-4 h-4 text-gray-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Email</p>
              <p className="text-gray-800 font-medium">{user.email ?? '—'}</p>
            </div>
            {user.isEmailVerified && (
              <span className="ml-auto text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">Verified</span>
            )}
          </div>

          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
              <Phone className="w-4 h-4 text-gray-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Phone</p>
              <p className="text-gray-800 font-medium">{user.phone ?? '—'}</p>
            </div>
            {user.isPhoneVerified && (
              <span className="ml-auto text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">Verified</span>
            )}
          </div>

          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
              <Shield className="w-4 h-4 text-gray-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">User ID</p>
              <p className="text-gray-600 font-mono text-xs break-all">{user.id}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
              <Calendar className="w-4 h-4 text-gray-500" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-medium">Joined</p>
              <p className="text-gray-800 font-medium">{formatDate(user.createdAt)}</p>
            </div>
          </div>

          {user.serviceLocation && (
            <div className="flex items-center gap-3 text-sm">
              <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-gray-500 text-xs font-bold">LOC</span>
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Service Location</p>
                <p className="text-gray-800 font-medium">{user.serviceLocation}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5">
          <button onClick={onClose} className="w-full btn-secondary py-2.5">Close</button>
        </div>
      </div>
    </div>
  )
}

export default function UsersPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['admin-users-list'],
    queryFn: () => accountApi.get('/admin/users').then(r => r.data),
  })

  const suspendMutation = useMutation({
    mutationFn: (id: string) => accountApi.patch(`/admin/users/${id}/suspend`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users-list'] }),
  })
  const activateMutation = useMutation({
    mutationFn: (id: string) => accountApi.patch(`/admin/users/${id}/activate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users-list'] }),
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountApi.delete(`/admin/users/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users-list'] }); setSelectedUser(null) },
  })

  const filtered = users.filter(u => {
    const matchSearch = `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(search.toLowerCase())
    const matchRole = roleFilter === 'ALL' || u.role === roleFilter
    return matchSearch && matchRole
  })

  return (
    <div className="space-y-5">
      {/* User detail modal */}
      {selectedUser && <UserModal user={selectedUser} onClose={() => setSelectedUser(null)} />}

      <div className="grid grid-cols-3 gap-4">
        <div className="card bg-primary-50 text-primary-700 p-4"><p className="text-2xl font-bold">{users.length}</p><p className="text-sm font-medium mt-0.5">Total Users</p></div>
        <div className="card bg-green-50 text-green-700 p-4"><p className="text-2xl font-bold">{users.filter(u => u.status === 'ACTIVE').length}</p><p className="text-sm font-medium mt-0.5">Active</p></div>
        <div className="card bg-red-50 text-red-700 p-4"><p className="text-2xl font-bold">{users.filter(u => u.status !== 'ACTIVE').length}</p><p className="text-sm font-medium mt-0.5">Inactive / Suspended</p></div>
      </div>

      <div className="card flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex-1 min-w-48">
          <Search className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email..." className="bg-transparent text-sm outline-none flex-1" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none bg-white">
          <option value="ALL">All Roles</option>
          <option value="CUSTOMER">Customer</option>
          <option value="TECHNICIAN">Technician</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Loading users…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['User', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs flex-shrink-0 overflow-hidden">
                          {u.avatarUrl ? <img src={u.avatarUrl} className="w-9 h-9 rounded-full object-cover" alt="" /> : initials(u.firstName, u.lastName)}
                        </div>
                        <span className="font-medium text-gray-800">{u.firstName} {u.lastName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                        u.role === 'TECHNICIAN' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                      }`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          title="View"
                          onClick={() => setSelectedUser(u)}
                          className="p-1.5 hover:bg-primary-50 rounded-lg transition-colors text-primary-600"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {u.status === 'ACTIVE' ? (
                          <button title="Suspend" onClick={() => suspendMutation.mutate(u.id)} className="p-1.5 hover:bg-orange-50 rounded-lg transition-colors text-orange-500">
                            <UserX className="w-4 h-4" />
                          </button>
                        ) : (
                          <button title="Activate" onClick={() => activateMutation.mutate(u.id)} className="p-1.5 hover:bg-green-50 rounded-lg transition-colors text-green-500">
                            <UserCheck className="w-4 h-4" />
                          </button>
                        )}
                        <button title="Delete" onClick={() => { if (confirm(`Delete ${u.firstName} ${u.lastName}?`)) deleteMutation.mutate(u.id) }} className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-red-500">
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
                <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="font-medium">No users found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
