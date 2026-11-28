import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, Wrench, CalendarCheck, Briefcase,
  Star, CreditCard, Bell, Settings, LogOut, Shield, BarChart3,
} from 'lucide-react'
import Logo from './Logo'
import { useAuthStore } from '../store/authStore'
import { initials } from '../lib/utils'

type NavItem = { to: string; icon: React.ComponentType<{ className?: string }>; label: string; badge?: number }

const navItems: NavItem[] = [
  { to: '/dashboard',       icon: LayoutDashboard, label: 'Dashboard'      },
  { to: '/users',           icon: Users,           label: 'Users'          },
  { to: '/technicians',     icon: Wrench,          label: 'Technicians'    },
  { to: '/bookings',        icon: CalendarCheck,   label: 'Bookings'       },
  { to: '/jobs',            icon: Briefcase,       label: 'Jobs'           },
  { to: '/reviews',         icon: Star,            label: 'Reviews'        },
  { to: '/payments',        icon: CreditCard,      label: 'Payments'       },
  { to: '/notifications',   icon: Bell,            label: 'Notifications'  },
  { to: '/reports',         icon: BarChart3,       label: 'Reports'        },
  { to: '/verifications',   icon: Shield,          label: 'Verifications'  },
  { to: '/settings',        icon: Settings,        label: 'Settings'       },
]

export default function Sidebar() {
  const { admin, logout } = useAuthStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <aside className="w-60 min-h-screen bg-primary-700 flex flex-col flex-shrink-0 fixed top-0 left-0 z-30">
      {/* Logo */}
      <div className="px-5 pt-5 pb-4 border-b border-primary-600">
        <Logo size="sm" />
        <p className="text-primary-200 text-xs mt-1 font-medium tracking-widest uppercase">Admin Portal</p>
      </div>

      {/* Admin info */}
      <div className="mx-3 mt-3 mb-2 bg-primary-600 rounded-2xl px-4 py-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary-700 font-bold text-sm flex-shrink-0">
          {admin?.avatarUrl
            ? <img src={admin.avatarUrl} className="w-10 h-10 rounded-full object-cover" alt="" />
            : initials(admin?.firstName, admin?.lastName) || 'AD'
          }
        </div>
        <div className="min-w-0">
          <p className="font-bold text-white text-sm truncate">{admin?.firstName} {admin?.lastName}</p>
          <p className="text-primary-200 text-xs truncate">{admin?.email}</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        {navItems.map(item => {
          const Icon = item.icon
          const active = pathname === item.to || (item.to !== '/dashboard' && pathname.startsWith(item.to))
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active ? 'bg-white text-primary-700 shadow-sm' : 'text-white/80 hover:bg-primary-600 hover:text-white'
              }`}
            >
              <Icon className="w-4.5 h-4.5 flex-shrink-0 w-5 h-5" />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
        <button
          onClick={() => { logout(); navigate('/login') }}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/80 hover:bg-primary-600 hover:text-white transition-all w-full mt-2"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      {/* Footer tag */}
      <div className="px-5 py-4 border-t border-primary-600">
        <p className="text-primary-300 text-xs text-center">DM HomeFix &copy; 2025</p>
      </div>
    </aside>
  )
}
