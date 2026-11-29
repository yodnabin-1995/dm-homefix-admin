import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 5000,
        style: {
          borderRadius: '12px',
          fontSize: '14px',
          fontWeight: '500',
          padding: '12px 16px',
          maxWidth: '420px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
        },
        success: {
          duration: 4000,
          iconTheme: { primary: '#16a34a', secondary: '#fff' },
          style: { background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' },
        },
        error: {
          duration: 6000,
          iconTheme: { primary: '#dc2626', secondary: '#fff' },
          style: { background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' },
        },
      }}
    />
  </StrictMode>,
)
