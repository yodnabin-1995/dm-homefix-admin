import { useQuery } from '@tanstack/react-query'
import { Bell, CheckCheck } from 'lucide-react'
import { notifApi } from '../lib/api'
import { formatDateTime } from '../lib/utils'

interface Notification {
  id: string; title: string; message: string; type?: string;
  read: boolean; createdAt: string; userId?: string;
}

const typeColor: Record<string, string> = {
  BOOKING:      'bg-blue-100 text-blue-700',
  PAYMENT:      'bg-green-100 text-green-700',
  VERIFICATION: 'bg-purple-100 text-purple-700',
  REVIEW:       'bg-red-100 text-red-700',
  USER:         'bg-gray-100 text-gray-700',
}

export default function NotificationsPage() {
  const { data: notifs = [], isLoading } = useQuery<Notification[]>({
    queryKey: ['admin-notifications'],
    queryFn: () => notifApi.get('/notifications').then(r => r.data),
  })

  const unread = notifs.filter(n => !n.read).length

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="card bg-primary-50 text-primary-700 p-4"><p className="text-2xl font-bold">{notifs.length}</p><p className="text-sm font-medium">Total Notifications</p></div>
        <div className="card bg-orange-50 text-orange-700 p-4"><p className="text-2xl font-bold">{unread}</p><p className="text-sm font-medium">Unread</p></div>
      </div>

      {isLoading ? (
        <div className="card text-center py-12 text-gray-400">Loading notifications…</div>
      ) : notifs.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="font-medium">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifs.map(n => (
            <div key={n.id} className={`card flex items-start gap-4 ${!n.read ? 'border-l-4 border-primary-500' : ''}`}>
              <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
                <Bell className="w-5 h-5 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{n.title}</p>
                    <p className="text-gray-600 text-sm mt-0.5">{n.message}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {n.type && (
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${typeColor[n.type] ?? 'bg-gray-100 text-gray-700'}`}>{n.type}</span>
                    )}
                    <p className="text-gray-400 text-xs whitespace-nowrap">{formatDateTime(n.createdAt)}</p>
                  </div>
                </div>
              </div>
              {n.read && <CheckCheck className="w-4 h-4 text-green-500 flex-shrink-0 mt-1" />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
