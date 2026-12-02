import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { useAuthStore } from '../store/authStore'

const pageTitles: Record<string, string> = {
  '/dashboard':     'Dashboard',
  '/users':         'User Management',
  '/technicians':   'Technician Management',
  '/bookings':      'Booking Management',
  '/jobs':          'Job Management',
  '/reviews':       'Reviews & Complaints',
  '/payments':      'Payment Management',
  '/notifications': 'Notifications',
  '/catalog':       'Service Catalog',
  '/reports':       'Reports & Analytics',
  '/verifications': 'Technician Verifications',
  '/settings':      'Settings',
}

export default function AdminLayout() {
  const { admin } = useAuthStore()
  const { pathname } = useLocation()

  if (!admin) return <Navigate to="/login" replace />

  const title = Object.entries(pageTitles).find(([k]) => pathname.startsWith(k))?.[1] ?? 'Admin'

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <TopBar title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
