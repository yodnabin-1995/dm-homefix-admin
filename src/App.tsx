import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AdminLayout from './components/AdminLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import TechniciansPage from './pages/TechniciansPage'
import BookingsPage from './pages/BookingsPage'
import JobsPage from './pages/JobsPage'
import ReviewsPage from './pages/ReviewsPage'
import PaymentsPage from './pages/PaymentsPage'
import VerificationsPage from './pages/VerificationsPage'
import NotificationsPage from './pages/NotificationsPage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'
import ServiceCatalogPage from './pages/ServiceCatalogPage'

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<AdminLayout />}>
            <Route path="/dashboard"     element={<DashboardPage />} />
            <Route path="/users"         element={<UsersPage />} />
            <Route path="/technicians"   element={<TechniciansPage />} />
            <Route path="/bookings"      element={<BookingsPage />} />
            <Route path="/jobs"          element={<JobsPage />} />
            <Route path="/reviews"       element={<ReviewsPage />} />
            <Route path="/payments"      element={<PaymentsPage />} />
            <Route path="/verifications" element={<VerificationsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/reports"       element={<ReportsPage />} />
            <Route path="/catalog"       element={<ServiceCatalogPage />} />
            <Route path="/settings"      element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
