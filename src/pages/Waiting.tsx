import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { boothApi } from '../api/booth.api'
import { usePolling } from '../hooks/usePolling'
import { BulbRow, SecondaryButton } from '../components/ui'

function Waiting() {
  const navigate = useNavigate()
  const { token } = useSessionStore()
  const [myPhoto, setMyPhoto] = useState<string | null>(null)

  const check = useCallback(async () => {
    if (!token) return
    const state = await boothApi.today(token)
    const activeExposure = state.exposures.find((e) => e.has_my_photo && !e.is_completed)
    if (activeExposure) setMyPhoto(activeExposure.my_photo_url)
    if (state.is_dispensed || state.exposures.some((e) => e.is_completed && e.has_my_photo)) {
      navigate('/strip', { replace: true })
    }
  }, [token, navigate])

  usePolling(check, 4000, !!token)

  return (
    <main
      style={{
        minHeight: '100svh',
        background: 'linear-gradient(180deg,#26120F,#150B09)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 34,
        boxSizing: 'border-box',
        textAlign: 'center',
        color: '#F0E3C8',
        fontFamily: 'Archivo, system-ui, sans-serif',
      }}
    >
      <BulbRow />
      <div style={{ width: 150, height: 96, display: 'flex', border: '4px solid #EFE3CB', boxShadow: '0 20px 44px rgba(0,0,0,.6)', marginTop: 32 }}>
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden', filter: 'sepia(.42) contrast(1.06)' }}>
          {myPhoto ? (
            <img src={myPhoto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', background: '#2A1512' }} />
          )}
        </div>
        <div style={{ flex: 1, background: '#180D0B', display: 'grid', placeItems: 'center', color: 'rgba(240,227,200,.35)', fontSize: 22 }}>◎</div>
      </div>
      <h2 style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 32, lineHeight: 1.08, margin: '30px 0 0' }}>
        Developing<br />
        <em style={{ fontWeight: 400 }}>one half.</em>
      </h2>
      <p style={{ margin: '12px 0 0', fontSize: 13.5, lineHeight: 1.6, color: 'rgba(240,227,200,.5)', maxWidth: 264 }}>
        Your half is in. The frame completes as soon as your partner sits down for theirs.
      </p>
      <SecondaryButton onClick={() => navigate('/today')} style={{ marginTop: 30, width: 'auto', padding: '14px 26px' }}>
        Back to today
      </SecondaryButton>
    </main>
  )
}

export default Waiting
