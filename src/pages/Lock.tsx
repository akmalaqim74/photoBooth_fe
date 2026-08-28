import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'

const formatTime = (date: Date): string => date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const formatDay = (date: Date): string => date.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })

function Lock() {
  const navigate = useNavigate()
  const { status, user } = useSessionStore()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000 * 30)
    return () => clearInterval(timer)
  }, [])

  const enterBooth = () => {
    if (status !== 'ready') return navigate('/auth')
    if (!user?.couple_id) return navigate('/pair')
    return navigate('/today')
  }

  const hint =
    status === 'loading'
      ? 'Getting the booth ready…'
      : status !== 'ready'
        ? 'Log in to open the booth.'
        : !user?.couple_id
          ? 'Pair with your partner to open the booth.'
          : 'Your booth is open. Step in for today’s exposure.'

  return (
    <main
      style={{
        minHeight: '100svh',
        background: 'linear-gradient(178deg, #3A1015 0%, #6B1D24 46%, #2A1512 100%)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        padding: '64px 22px 34px',
        boxSizing: 'border-box',
      }}
    >
      {/* Velvet-curtain texture -- a flat gradient reads as a website
          background; this subtle repeating stripe is what makes it feel
          like the inside of a booth. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'repeating-linear-gradient(90deg, rgba(0,0,0,.34) 0px, rgba(255,255,255,.05) 13px, rgba(0,0,0,.34) 27px)',
          opacity: 0.55,
          pointerEvents: 'none',
        }}
      />

      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ textAlign: 'center', marginTop: 12 }}>
          <div style={{ font: '500 12.5px/1 Archivo', letterSpacing: '.2em', textTransform: 'uppercase', opacity: 0.7 }}>
            {formatDay(now)}
          </div>
          <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 400, fontSize: 84, lineHeight: 1.08, letterSpacing: '-.02em' }}>
            {formatTime(now)}
          </div>
        </div>

        <div
          style={{
            marginTop: 38,
            background: 'rgba(20,10,9,.62)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(192,138,46,.45)',
            borderRadius: 6,
            padding: 15,
            display: 'flex',
            gap: 13,
            animation: 'slideUp .5s ease both',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 5,
              background: 'linear-gradient(160deg,#E8B65A,#A9741F)',
              display: 'grid',
              placeItems: 'center',
              color: '#2A1512',
              fontSize: 17,
              flex: 'none',
            }}
          >
            ◎
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div style={{ font: '700 11px/1 Archivo', letterSpacing: '.16em', textTransform: 'uppercase' }}>Halfsies</div>
              <div style={{ fontSize: 11, opacity: 0.5 }}>now</div>
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.45, marginTop: 6, color: 'rgba(240,227,200,.9)' }}>{hint}</div>
          </div>
        </div>

        <div style={{ flex: 1 }} />

        <button
          onClick={enterBooth}
          disabled={status === 'loading'}
          style={{
            background: 'linear-gradient(180deg,#E8B65A,#A9741F)',
            color: '#2A1512',
            border: 0,
            borderRadius: 4,
            padding: 16,
            font: '700 12px Archivo',
            letterSpacing: '.2em',
            textTransform: 'uppercase',
            cursor: status === 'loading' ? 'wait' : 'pointer',
            opacity: status === 'loading' ? 0.6 : 1,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5)',
          }}
        >
          Enter the booth
        </button>
        <div style={{ textAlign: 'center', fontSize: 11, opacity: 0.45, marginTop: 15, letterSpacing: '.1em' }}>
          swipe up to unlock
        </div>
      </div>
    </main>
  )
}

export default Lock
