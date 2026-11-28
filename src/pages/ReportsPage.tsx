import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { bookingApi, accountApi, paymentApi, reviewApi } from '../lib/api'
import { currency } from '../lib/utils'

export default function ReportsPage() {
  const { data: bookings = [] } = useQuery<{ id: string; preferredSchedule: string; serviceCategoryId: string; status: string }[]>({
    queryKey: ['reports-bookings'],
    queryFn: () => bookingApi.get('/bookings').then(r => r.data),
  })
  const { data: users = [] } = useQuery<{ id: string; createdAt: string; role: string }[]>({
    queryKey: ['reports-users'],
    queryFn: () => accountApi.get('/admin/users').then(r => r.data),
  })
  const { data: payments = [] } = useQuery<{ id: string; amount: number; status: string; createdAt: string }[]>({
    queryKey: ['reports-payments'],
    queryFn: () => paymentApi.get('/payments').then(r => r.data),
  })
  const { data: reviews = [] } = useQuery<{ id: string; rating: number }[]>({
    queryKey: ['reports-reviews'],
    queryFn: () => reviewApi.get('/reviews').then(r => r.data),
  })

  const totalRevenue = payments.filter(p => p.status === 'PAID').reduce((s, p) => s + (p.amount ?? 0), 0)
  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—'

  // Aggregate bookings per month
  const bookingsByMonth = bookings.reduce<Record<string, number>>((acc, b) => {
    const m = new Date(b.preferredSchedule).toLocaleString('en-US', { month: 'short' })
    acc[m] = (acc[m] ?? 0) + 1
    return acc
  }, {})
  const bookingTrend = Object.entries(bookingsByMonth).map(([month, bookings]) => ({ month, bookings }))

  // Aggregate revenue per month
  const revenueByMonth = payments.filter(p => p.status === 'PAID').reduce<Record<string, number>>((acc, p) => {
    const m = new Date(p.createdAt).toLocaleString('en-US', { month: 'short' })
    acc[m] = (acc[m] ?? 0) + (p.amount ?? 0)
    return acc
  }, {})
  const revenueTrend = Object.entries(revenueByMonth).map(([month, revenue]) => ({ month, revenue }))

  // Aggregate new users per month
  const usersByMonth = users.reduce<Record<string, number>>((acc, u) => {
    const m = new Date(u.createdAt).toLocaleString('en-US', { month: 'short' })
    acc[m] = (acc[m] ?? 0) + 1
    return acc
  }, {})
  const userTrend = Object.entries(usersByMonth).map(([month, users]) => ({ month, users }))

  // Top services by booking count
  const serviceCount = bookings.reduce<Record<string, number>>((acc, b) => {
    acc[b.serviceCategoryId] = (acc[b.serviceCategoryId] ?? 0) + 1
    return acc
  }, {})
  const topServices = Object.entries(serviceCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([service, count]) => ({ service, bookings: count }))

  const EmptyChart = () => (
    <div className="flex items-center justify-center h-full text-gray-400 text-sm">No data yet</div>
  )

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card bg-green-50 text-green-700 p-4"><p className="text-2xl font-bold">{currency(totalRevenue)}</p><p className="text-sm font-medium mt-0.5">Total Revenue</p></div>
        <div className="card bg-primary-50 text-primary-700 p-4"><p className="text-2xl font-bold">{bookings.length}</p><p className="text-sm font-medium mt-0.5">Total Bookings</p></div>
        <div className="card bg-blue-50 text-blue-700 p-4"><p className="text-2xl font-bold">{users.length}</p><p className="text-sm font-medium mt-0.5">Total Users</p></div>
        <div className="card bg-yellow-50 text-yellow-700 p-4"><p className="text-2xl font-bold">{avgRating}</p><p className="text-sm font-medium mt-0.5">Avg Rating</p></div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card">
          <h2 className="font-bold text-gray-900 text-sm mb-4">Monthly Bookings</h2>
          <ResponsiveContainer width="100%" height={200}>
            {bookingTrend.length > 0 ? (
              <AreaChart data={bookingTrend}>
                <defs>
                  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={28} />
                <Tooltip />
                <Area type="monotone" dataKey="bookings" stroke="#2563eb" strokeWidth={2} fill="url(#bg)" />
              </AreaChart>
            ) : <EmptyChart />}
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-bold text-gray-900 text-sm mb-4">Monthly Revenue (ETB)</h2>
          <ResponsiveContainer width="100%" height={200}>
            {revenueTrend.length > 0 ? (
              <BarChart data={revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={45} />
                <Tooltip formatter={(v) => [`ETB ${Number(v ?? 0)}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : <EmptyChart />}
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2 className="font-bold text-gray-900 text-sm mb-4">New User Registrations</h2>
        <ResponsiveContainer width="100%" height={180}>
          {userTrend.length > 0 ? (
            <LineChart data={userTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} width={28} />
              <Tooltip />
              <Line type="monotone" dataKey="users" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 4 }} />
            </LineChart>
          ) : <EmptyChart />}
        </ResponsiveContainer>
      </div>

      {/* Top services */}
      {topServices.length > 0 && (
        <div className="card overflow-hidden p-0">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-sm">Top Services by Bookings</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>{['Service', 'Bookings'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {topServices.map(s => (
                <tr key={s.service} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{s.service}</td>
                  <td className="px-4 py-3 text-gray-600">{s.bookings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
