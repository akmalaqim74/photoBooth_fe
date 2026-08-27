import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'

function RequireAuth({ children }: { children: ReactNode }) {
  const status = useSessionStore((s) => s.status)

  if (status === 'idle' || status === 'error') return <Navigate to="/auth" replace />

  if (status === 'loading') {
    return (
      <main style={{ minHeight: '100svh', background: '#1A0D0B', color: 'rgba(240,227,200,.6)', padding: 52, fontFamily: 'Archivo, system-ui, sans-serif' }}>
        Getting the booth ready…
      </main>
    )
  }

  return <>{children}</>
}

export default RequireAuth
