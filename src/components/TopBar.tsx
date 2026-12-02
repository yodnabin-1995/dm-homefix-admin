import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, Search } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { initials } from '../lib/utils'
import { useQuery } from '@tanstack/react-query'
import { notifApi } from '../lib/api'

export default function TopBar({ title }: { title: string }) {
  const { admin, logout } = useAuthStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['notif-unread-count'],
    queryFn: () => notifApi.get('/notifications/my/unread-count').then(r => r.data),
    refetchInterval: 30000,
    enabled: !!admin,
  })
  const unreadCount = unreadData?.count ?? 0

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <header className="h-14 bg-white border-b border-gray-100 shadow-sm flex items-center justify-between px-6 sticky top-0 z-20">
      <h1 className="text-lg font-bold text-gray-900">{title}</h1>

      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 w-56">
          <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <input className="bg-transparent text-sm outline-none flex-1 text-gray-700 placeholder-gray-400" placeholder="Search..." />
        </div>

        {/* Notifications */}
        <Link to="/notifications" className="relative p-1.5 hover:bg-gray-100 rounded-full transition-colors">
          <Bell className="w-5 h-5 text-gray-600" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-orange-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {/* User menu */}
        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen(o => !o)}
            className="flex items-center gap-2 hover:bg-gray-50 rounded-full px-3 py-1.5 transition-colors"
          >
            <div className="w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {initials(admin?.firstName, admin?.lastName) || 'AD'}
            </div>
            <span className="text-sm font-medium text-gray-700 hidden md:block">{admin?.firstName} {admin?.lastName}</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
          </button>
          {open && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
              <Link to="/settings" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm hover:bg-gray-50">Settings</Link>
              <hr className="my-1 border-gray-100" />
              <button
                onClick={() => { logout(); navigate('/login') }}
                className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
