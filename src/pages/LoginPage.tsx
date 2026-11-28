import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react'
import { accountApi } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import Logo from '../components/Logo'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await accountApi.post('/auth/login', { identifier: email, password })
      // Backend returns only tokens — decode the JWT to get role, then fetch profile
      const payload = JSON.parse(atob(data.accessToken.split('.')[1]))
      if (payload.role !== 'ADMIN') {
        setError('Access denied. Admin accounts only.')
        setLoading(false)
        return
      }
      // Store token so the profile request is authenticated
      localStorage.setItem('admin_token', data.accessToken)
      // Fetch full profile
      const { data: profile } = await accountApi.get('/profile')
      setAuth({ id: profile.id, firstName: profile.firstName, lastName: profile.lastName, email: profile.email, role: profile.role, avatarUrl: profile.avatarUrl }, data.accessToken)
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img src="/images/background.png" alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-primary-900/80" />
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="mb-8">
            <Logo size="lg" />
          </div>
          <h2 className="text-4xl font-bold mb-4 leading-tight">Admin Control Center</h2>
          <p className="text-primary-200 text-lg leading-relaxed">
            Manage users, technicians, bookings, payments and all platform operations from one place.
          </p>
          <div className="mt-10 flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-2xl px-5 py-4">
            <Shield className="w-8 h-8 text-primary-300 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm">Restricted Access</p>
              <p className="text-primary-300 text-xs">Only verified admin accounts can sign in here.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <Logo size="md" />
          </div>
          <div className="card">
            <div className="text-center mb-8">
              <div className="w-14 h-14 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Shield className="w-7 h-7 text-primary-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Sign In</h1>
              <p className="text-gray-500 text-sm mt-1">DM HomeFix Administration Portal</p>
            </div>

            {error && (
              <div className="mb-5 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="admin@dmhomefix.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowPw(o => !o)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 text-base disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
