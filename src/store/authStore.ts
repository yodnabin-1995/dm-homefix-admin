import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AdminUser {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
  avatarUrl?: string
}

interface AuthState {
  admin: AdminUser | null
  token: string | null
  setAuth: (admin: AdminUser, token: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      admin: null,
      token: null,
      setAuth: (admin, token) => {
        localStorage.setItem('admin_token', token)
        set({ admin, token })
      },
      logout: () => {
        localStorage.removeItem('admin_token')
        set({ admin: null, token: null })
      },
    }),
    { name: 'admin-auth' },
  ),
)
