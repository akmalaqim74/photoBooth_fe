import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { pairApi } from '../api/pair.api'
import { ApiError } from '../api/client'
import { usePolling } from '../hooks/usePolling'
import { EyebrowLabel, ErrorText, GhostButton, PrimaryButton, SecondaryButton, Shell, TextInput } from '../components/ui'

type View = 'choose' | 'send' | 'claim'

const remaining = (expiresAt: string): string => {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (ms <= 0) return 'expired'
  const totalSeconds = Math.floor(ms / 1000)
  return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60).toString().padStart(2, '0')}`
}

function Pair() {
  const navigate = useNavigate()
  const { status, token, user, refreshUser } = useSessionStore()
  const [view, setView] = useState<View>('choose')
  const [code, setCode] = useState<string | null>(null)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [claimInput, setClaimInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [, forceTick] = useState(0)

  useEffect(() => {
    if (status === 'ready' && user?.couple_id) navigate('/today', { replace: true })
  }, [status, user, navigate])

  useEffect(() => {
    if (view !== 'send' || !expiresAt) return
    const timer = setInterval(() => forceTick((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [view, expiresAt])

  // No realtime layer on the backend -- poll for the partner joining instead.
  usePolling(
    async () => {
      if (!token) return
      const result = await pairApi.status(token)
      if (result.is_paired) {
        await refreshUser()
      }
    },
    3000,
    view === 'send' && !!token,
  )

  const timeLeft = useMemo(() => (expiresAt ? remaining(expiresAt) : null), [expiresAt])

  const startSend = async () => {
    if (!token) return
    setBusy(true)
    setErrorMsg(null)
    try {
      const result = await pairApi.invite(token)
      setCode(result.code)
      setExpiresAt(result.expires_at)
      setView('send')
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Could not create a pairing code. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const submitClaim = async () => {
    if (!token) return
    setBusy(true)
    setErrorMsg(null)
    try {
      await pairApi.join(token, claimInput.trim().toUpperCase())
      await refreshUser()
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Could not pair. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (status === 'loading' || status === 'idle') {
    return (
      <Shell>
        <p style={{ color: 'rgba(240,227,200,.6)' }}>Getting the booth ready…</p>
      </Shell>
    )
  }

  return (
    <Shell>
      <EyebrowLabel>Step 02 · two seats</EyebrowLabel>
      <h2 style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 40, lineHeight: 1, margin: '13px 0 9px' }}>
        Who's taking<br />
        <em style={{ fontWeight: 400 }}>the other seat?</em>
      </h2>

      {view === 'choose' && (
        <>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'rgba(240,227,200,.55)' }}>
            Hand them a token, or enter theirs. One token, one seat — the booth only fits two.
          </p>
          {errorMsg && <ErrorText>{errorMsg}</ErrorText>}
          <div style={{ display: 'flex', gap: 9, marginTop: 20 }}>
            <PrimaryButton onClick={startSend} disabled={busy}>Send token</PrimaryButton>
            <SecondaryButton onClick={() => setView('claim')} disabled={busy}>I have one</SecondaryButton>
          </div>
        </>
      )}

      {view === 'send' && (
        <>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'rgba(240,227,200,.55)' }}>
            Send this to your partner. It only works once.
          </p>
          <div
            style={{
              margin: '24px 0 0',
              border: '1px solid rgba(192,138,46,.5)',
              borderRadius: 5,
              padding: '26px 20px',
              textAlign: 'center',
              background: 'linear-gradient(180deg,rgba(192,138,46,.14),transparent)',
            }}
          >
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 48, letterSpacing: '.16em', lineHeight: 1, color: '#E8B65A' }}>
              {code}
            </div>
            <div style={{ font: '600 10px Archivo', letterSpacing: '.2em', textTransform: 'uppercase', color: 'rgba(240,227,200,.42)', marginTop: 11 }}>
              {timeLeft === 'expired' ? 'expired — generate a new one' : `expires in ${timeLeft}`}
            </div>
          </div>
          {timeLeft === 'expired' ? (
            <PrimaryButton onClick={startSend} style={{ marginTop: 14 }}>Generate new code</PrimaryButton>
          ) : (
            <p style={{ marginTop: 14, fontSize: 12.5, color: 'rgba(240,227,200,.45)', textAlign: 'center' }}>
              Waiting for them to enter it…
            </p>
          )}
          <GhostButton onClick={() => setView('choose')}>Back</GhostButton>
        </>
      )}

      {view === 'claim' && (
        <>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'rgba(240,227,200,.55)' }}>
            Enter the 5-character code they sent you.
          </p>
          <div style={{ marginTop: 20 }}>
            <TextInput
              value={claimInput}
              onChange={(e) => setClaimInput(e.target.value.toUpperCase().slice(0, 5))}
              placeholder="7QK42"
              autoCapitalize="characters"
              style={{
                fontSize: 24,
                letterSpacing: '.3em',
                textAlign: 'center',
                fontFamily: "'Bodoni Moda', serif",
                borderColor: errorMsg ? '#C9566B' : undefined,
              }}
            />
          </div>
          {errorMsg && <ErrorText>{errorMsg}</ErrorText>}
          <PrimaryButton onClick={submitClaim} disabled={busy || claimInput.length !== 5} style={{ marginTop: 14 }}>
            {busy ? 'Pairing…' : 'Pair up'}
          </PrimaryButton>
          <GhostButton
            onClick={() => {
              setView('choose')
              setErrorMsg(null)
            }}
          >
            Back
          </GhostButton>
        </>
      )}
    </Shell>
  )
}

export default Pair
