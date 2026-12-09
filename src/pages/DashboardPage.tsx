import { useQuery } from '@tanstack/react-query'
import {
  Users, Wrench, CalendarCheck, CreditCard,
  TrendingUp, Star, Clock, CheckCircle,
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { Link } from 'react-router-dom'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { bookingApi, accountApi, paymentApi, tvApi } from '../lib/api'
import { formatDateTime, currency } from '../lib/utils'

const PIE_COLORS = ['#3b82f6', '#f97316', '#8b5cf6', '#10b981', '#9ca3af']

export default function DashboardPage() {
  const { data: bookings = [] } = useQuery<{ id: string; customerId: string; serviceCategoryId: string; preferredSchedule: string; status: string }[]>({
    queryKey: ['admin-bookings'],
    queryFn: () => bookingApi.get('/bookings/admin').then(r => r.data),
  })

  const { data: users = [] } = useQuery<{ id: string; role: string; status: string }[]>({
    queryKey: ['admin-users'],
    queryFn: () => accountApi.get('/admin/users').then(r => r.data),
  })

  // Payments: fetch from the account of completed bookings via payment-service per-booking endpoint
  // For the dashboard total we sum up payments from the jobs that have amounts
  // The /payments endpoint doesn't exist — use /payments/booking/:id per booking (expensive)
  // Instead derive revenue from bookings count for now — a dedicated admin stats endpoint is needed
  const { data: payments = [] } = useQuery<{ id: string; amountMinorUnits: number; status: string; createdAt: string }[]>({
    queryKey: ['admin-payments'],
    queryFn: () => paymentApi.get('/payments/admin').then(r => r.data).catch(() => []),
  })

  const { data: verifications = [] } = useQuery<{ id: string; status: string }[]>({
    queryKey: ['admin-verifications-count'],
    queryFn: () => tvApi.get('/verification/applications/all').then(r => r.data),
  })

  const totalUsers = users.length
  const totalBookings = bookings.length
  const totalRevenue = payments.filter(p => p.status === 'PAID' || p.status === 'SUCCESSFUL').reduce((s, p) => s + ((p.amountMinorUnits ?? 0) / 100), 0)
  const pendingVerifications = verifications.filter(v => v.status === 'PENDING_REVIEW' || v.status === 'RESUBMITTED').length
  const activeTechnicians = users.filter(u => u.role === 'TECHNICIAN' && u.status === 'ACTIVE').length
  const pendingBookings = bookings.filter(b => b.status === 'PENDING').length
  const completedBookings = bookings.filter(b => b.status === 'COMPLETED').length

  // Build booking trend from real data grouped by month
  const bookingsByMonth = bookings.reduce<Record<string, number>>((acc, b) => {
    const month = new Date(b.preferredSchedule).toLocaleString('en-US', { month: 'short' })
    acc[month] = (acc[month] ?? 0) + 1
    return acc
  }, {})
  const bookingTrend = Object.entries(bookingsByMonth).map(([month, count]) => ({ month, bookings: count }))

  // Build revenue trend from real data
  const revenueByMonth = payments.filter(p => p.status === 'PAID' || p.status === 'SUCCESSFUL').reduce<Record<string, number>>((acc, p) => {
    const month = new Date(p.createdAt).toLocaleString('en-US', { month: 'short' })
    acc[month] = (acc[month] ?? 0) + ((p.amountMinorUnits ?? 0) / 100)
    return acc
  }, {})
  const revenueTrend = Object.entries(revenueByMonth).map(([month, revenue]) => ({ month, revenue }))

  const recentBookings = bookings.slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Primary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users"           value={totalUsers}             icon={Users}         iconBg="bg-primary-50" iconColor="text-primary-600" />
        <StatCard title="Total Bookings"        value={totalBookings}          icon={CalendarCheck} iconBg="bg-green-50"   iconColor="text-green-600" />
        <StatCard title="Total Revenue"         value={currency(totalRevenue)} icon={CreditCard}    iconBg="bg-purple-50"  iconColor="text-purple-600" />
        <StatCard title="Pending Verifications" value={pendingVerifications}   icon={Wrench}        iconBg="bg-orange-50"  iconColor="text-orange-600" subtitle="Awaiting review" />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Technicians" value={activeTechnicians}  icon={CheckCircle} iconBg="bg-green-50"  iconColor="text-green-600" />
        <StatCard title="Completed Services" value={completedBookings}  icon={Star}        iconBg="bg-yellow-50" iconColor="text-yellow-500" />
        <StatCard title="Pending Bookings"   value={pendingBookings}    icon={Clock}       iconBg="bg-orange-50" iconColor="text-orange-600" />
        <StatCard title="Total Revenue"      value={currency(totalRevenue)} icon={TrendingUp} iconBg="bg-blue-50" iconColor="text-blue-600" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900 text-sm">Booking Trend</h2>
          </div>
          {bookingTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={bookingTrend}>
                <defs>
                  <linearGradient id="bgrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#2563eb" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} width={24} />
                <Tooltip />
                <Area type="monotone" dataKey="bookings" stroke="#2563eb" strokeWidth={2} fill="url(#bgrad)" dot={{ fill: '#2563eb', r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No booking data yet</div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900 text-sm">Revenue (ETB)</h2>
          </div>
          {revenueTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} width={40} />
                <Tooltip formatter={(v) => [`ETB ${Number(v ?? 0)}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No revenue data yet</div>
          )}
        </div>

        <div className="card">
          <h2 className="font-bold text-gray-900 text-sm mb-3">Booking Status</h2>
          {bookings.length > 0 ? (() => {
            const statusCount = bookings.reduce<Record<string, number>>((acc, b) => {
              acc[b.status] = (acc[b.status] ?? 0) + 1
              return acc
            }, {})
            const pieData = Object.entries(statusCount).map(([name, value]) => ({ name, value }))
            return (
              <>
                <div className="flex justify-center mb-2">
                  <ResponsiveContainer width={140} height={130}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={38} outerRadius={62} dataKey="value">
                        {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1">
                  {pieData.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-gray-600">{d.name.replace('_', ' ')}</span>
                      </div>
                      <span className="font-semibold text-gray-700">{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )
          })() : (
            <div className="h-40 flex items-center justify-center text-gray-400 text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Recent bookings */}
      <div className="card overflow-hidden p-0">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">Recent Bookings</h2>
          <Link to="/bookings" className="text-xs text-primary-600 font-semibold hover:underline">View All</Link>
        </div>
        {recentBookings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['ID', 'Customer', 'Service', 'Date', 'Status'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentBookings.map(b => (
                  <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-xs font-mono text-gray-500">{b.id.slice(0, 8)}…</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{b.customerId}</td>
                    <td className="px-4 py-3 text-gray-600">{b.serviceCategoryId}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{formatDateTime(b.preferredSchedule)}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-400">
            <CalendarCheck className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="font-medium">No bookings yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
