import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { EyebrowLabel, ErrorText, PrimaryButton, Shell, TextInput } from '../components/ui'

function Auth() {
  const navigate = useNavigate()
  const { login, register } = useSessionStore()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'login') {
        await login({ email, password })
      } else {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
        await register({ email, password, display_name: displayName, timezone })
      }
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell background="linear-gradient(180deg,#2A1512,#140A09 70%)">
      <EyebrowLabel>Halfsies</EyebrowLabel>
      <h1 style={{ fontSize: 34, margin: '13px 0 6px' }}>
        {mode === 'login' ? (
          <>
            Welcome<br />
            <em style={{ fontWeight: 400 }}>back.</em>
          </>
        ) : (
          <>
            Set up<br />
            <em style={{ fontWeight: 400 }}>the booth.</em>
          </>
        )}
      </h1>
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'rgba(240,227,200,.55)' }}>
        {mode === 'login' ? 'Log in to your booth.' : 'One account per person — you\'ll pair up with your partner next.'}
      </p>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
        {mode === 'register' && (
          <TextInput
            placeholder="Your name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        )}
        <TextInput
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
        <TextInput
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          minLength={6}
          required
        />
        {error && <ErrorText>{error}</ErrorText>}
        <PrimaryButton type="submit" disabled={busy} style={{ marginTop: 8 }}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
        </PrimaryButton>
      </form>

      <button
        onClick={() => {
          setMode(mode === 'login' ? 'register' : 'login')
          setError(null)
        }}
        style={{
          marginTop: 18,
          background: 'transparent',
          border: 0,
          color: 'rgba(240,227,200,.5)',
          font: '600 12px Archivo',
          cursor: 'pointer',
          textAlign: 'center',
        }}
      >
        {mode === 'login' ? "Don't have an account? Create one" : 'Already have an account? Log in'}
      </button>
    </Shell>
  )
}

export default Auth
