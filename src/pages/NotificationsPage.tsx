import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Bell, CheckCheck, Trash2, X,
  CalendarCheck, CreditCard, Shield, Star, Briefcase, Settings,
  Send, Loader2, Users,
} from 'lucide-react'
import { notifApi, accountApi } from '../lib/api'
import { formatDateTime } from '../lib/utils'
import toast from 'react-hot-toast'

interface Notification {
  id: string; subject: string; body: string; type: string;
  read: boolean; createdAt: string; recipientId: string;
}

interface Account {
  id: string; firstName: string; lastName: string; email: string; role: string;
}

const TYPE_CFG: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string }> = {
  BOOKING:      { icon: CalendarCheck, color: 'text-blue-600',   bg: 'bg-blue-50'   },
  PAYMENT:      { icon: CreditCard,    color: 'text-green-600',  bg: 'bg-green-50'  },
  VERIFICATION: { icon: Shield,        color: 'text-purple-600', bg: 'bg-purple-50' },
  REVIEW:       { icon: Star,          color: 'text-yellow-500', bg: 'bg-yellow-50' },
  JOB:          { icon: Briefcase,     color: 'text-orange-600', bg: 'bg-orange-50' },
  SYSTEM:       { icon: Settings,      color: 'text-gray-600',   bg: 'bg-gray-100'  },
  GENERAL:      { icon: Bell,          color: 'text-primary-600',bg: 'bg-primary-50'},
}

export default function NotificationsPage() {
  const qc = useQueryClient()
  const [sendOpen, setSendOpen] = useState(false)
  const [sendForm, setSendForm] = useState({
    recipientId: '', type: 'GENERAL', subject: '', body: '', channel: 'in-app', language: 'en',
  })

  const { data: notifs = [], isLoading } = useQuery<Notification[]>({
    queryKey: ['admin-notifications'],
    queryFn: () => notifApi.get('/notifications/my').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: users = [] } = useQuery<Account[]>({
    queryKey: ['admin-users-for-notif'],
    queryFn: () => accountApi.get('/admin/users').then(r => r.data),
  })

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['notif-unread-count'],
    queryFn: () => notifApi.get('/notifications/my/unread-count').then(r => r.data),
    refetchInterval: 30000,
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notifApi.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-notifications', 'notif-unread-count'] }),
  })
  const markAllMutation = useMutation({
    mutationFn: () => notifApi.patch('/notifications/read-all'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-notifications', 'notif-unread-count'] }); toast.success('All marked as read') },
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => notifApi.delete(`/notifications/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-notifications', 'notif-unread-count'] }); toast.success('Deleted') },
  })
  const deleteAllMutation = useMutation({
    mutationFn: () => notifApi.delete('/notifications'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-notifications', 'notif-unread-count'] }); toast.success('All cleared') },
  })
  const sendMutation = useMutation({
    mutationFn: (body: typeof sendForm) => notifApi.post('/notifications', body),
    onSuccess: () => {
      toast.success('Notification sent!')
      setSendOpen(false)
      setSendForm({ recipientId: '', type: 'GENERAL', subject: '', body: '', channel: 'in-app', language: 'en' })
    },
    onError: () => toast.error('Failed to send notification'),
  })

  const unread = unreadData?.count ?? notifs.filter(n => !n.read).length

  return (
    <div className="space-y-5">

      {/* Send notification modal */}
      {sendOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSendOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                <Send className="w-5 h-5 text-primary-600" /> Send Notification
              </h2>
              <button onClick={() => setSendOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Recipient *</label>
                <select className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                  value={sendForm.recipientId} onChange={e => setSendForm(f => ({ ...f, recipientId: e.target.value }))}>
                  <option value="">Select user…</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.email}) — {u.role}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Type</label>
                  <select className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none bg-white"
                    value={sendForm.type} onChange={e => setSendForm(f => ({ ...f, type: e.target.value }))}>
                    {['GENERAL','BOOKING','PAYMENT','VERIFICATION','REVIEW','JOB','SYSTEM'].map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Channel</label>
                  <select className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none bg-white"
                    value={sendForm.channel} onChange={e => setSendForm(f => ({ ...f, channel: e.target.value }))}>
                    <option value="in-app">In-App</option>
                    <option value="email">Email</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Subject *</label>
                <input className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Notification subject…"
                  value={sendForm.subject} onChange={e => setSendForm(f => ({ ...f, subject: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Message *</label>
                <textarea rows={3} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  placeholder="Notification body…"
                  value={sendForm.body} onChange={e => setSendForm(f => ({ ...f, body: e.target.value }))} />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setSendOpen(false)} className="flex-1 btn-secondary py-2.5">Cancel</button>
                <button
                  disabled={!sendForm.recipientId || !sendForm.subject || !sendForm.body || sendMutation.isPending}
                  onClick={() => sendMutation.mutate(sendForm)}
                  className="flex-1 btn-primary py-2.5 flex items-center justify-center gap-2 disabled:opacity-50">
                  {sendMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats + actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-4">
          <div className="card bg-primary-50 text-primary-700 p-4 min-w-32">
            <p className="text-2xl font-bold">{notifs.length}</p>
            <p className="text-sm font-medium">Total</p>
          </div>
          <div className="card bg-orange-50 text-orange-700 p-4 min-w-32">
            <p className="text-2xl font-bold">{unread}</p>
            <p className="text-sm font-medium">Unread</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setSendOpen(true)}
            className="btn-primary flex items-center gap-2">
            <Send className="w-4 h-4" /> Send Notification
          </button>
          {unread > 0 && (
            <button onClick={() => markAllMutation.mutate()} disabled={markAllMutation.isPending}
              className="btn-secondary flex items-center gap-2">
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          )}
          {notifs.length > 0 && (
            <button onClick={() => { if (confirm('Clear all?')) deleteAllMutation.mutate() }}
              className="flex items-center gap-2 text-sm text-red-500 border border-red-200 px-4 py-2 rounded-xl hover:bg-red-50 font-semibold transition-colors">
              <Trash2 className="w-4 h-4" /> Clear All
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="card text-center py-12 text-gray-400">Loading notifications…</div>
      ) : notifs.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="font-medium">No notifications yet</p>
          <button onClick={() => setSendOpen(true)} className="mt-3 text-primary-600 text-sm hover:underline flex items-center gap-1 mx-auto">
            <Send className="w-3.5 h-3.5" /> Send your first notification
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {notifs.map(n => {
            const cfg = TYPE_CFG[n.type] ?? TYPE_CFG.GENERAL
            const Icon = cfg.icon
            return (
              <div key={n.id} onClick={() => !n.read && markReadMutation.mutate(n.id)}
                className={`group flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition-all ${
                  n.read ? 'bg-white border-gray-100 hover:border-gray-200' : 'bg-white border-primary-200 shadow-sm'
                }`}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.bg}`}>
                  <Icon className={`w-5 h-5 ${cfg.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm ${n.read ? 'text-gray-700' : 'font-semibold text-gray-900'}`}>{n.subject}</p>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {!n.read && <span className="w-2 h-2 bg-primary-600 rounded-full" />}
                      <button onClick={e => { e.stopPropagation(); deleteMutation.mutate(n.id) }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 rounded-lg text-red-400 transition-all">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs text-gray-400">{formatDateTime(n.createdAt)}</span>
                    <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
                      {n.type}
                    </span>
                    {n.read && <CheckCheck className="w-3 h-3 text-gray-300" />}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* How-to info */}
      <div className="card bg-blue-50 border border-blue-100 p-4">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-800 space-y-1">
            <p className="font-semibold">About Admin Notifications</p>
            <p>This panel shows notifications sent to <strong>your admin account</strong>. Use the <strong>Send Notification</strong> button to send messages to any user on the platform.</p>
            <p>Customer and technician notifications are automatically sent when bookings are created, confirmed, assigned and completed.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
