import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { boothApi } from '../api/booth.api'
import { useCamera } from '../hooks/useCamera'
import { LOOKS_METADATA, type ValidLook } from '../constants/theme'
import { BulbRow, IconButton } from '../components/ui'
import type { ExposureSlotDetail } from '../types/domain'

type Phase = 'idle' | 'counting' | 'flashing' | 'preview' | 'uploading'

function Capture() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const slotIndex = Number(params.get('slot') ?? '0')
  const isTogether = params.get('together') === '1'
  const { token, user } = useSessionStore()
  // Seat A's box is always first (top), seat B's always second (bottom) --
  // fixed regardless of who's shooting, matching the same rule applied on
  // Today/Strip (seat A left, seat B right; stacked here, so top/bottom is
  // the equivalent axis).
  const mineOnTop = user?.seat !== 'B'
  const { videoRef, ready, error: cameraError, capture, retry: retryCamera } = useCamera()

  const [exposure, setExposure] = useState<ExposureSlotDetail | null>(null)
  const [look, setLook] = useState<ValidLook>('Sepia')
  const [phase, setPhase] = useState<Phase>('idle')
  const [count, setCount] = useState(3)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const capturedBlobRef = useRef<Blob | null>(null)

  useEffect(() => {
    if (!token) return
    boothApi.today(token).then((state) => {
      setLook(state.look as ValidLook)
      setExposure(state.exposures.find((e) => e.slot_index === slotIndex) ?? null)
    })
  }, [token, slotIndex])

  // Revoke the object URL on unmount/replacement so we don't leak memory.
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const shoot = () => {
    if (phase !== 'idle') return
    setPhase('counting')
    setCount(3)

    const step = (n: number) => {
      if (n === 0) {
        setPhase('flashing')
        setTimeout(async () => {
          const blob = await capture()
          if (!blob) {
            setError('Could not capture the photo. Try again.')
            setPhase('idle')
            return
          }
          capturedBlobRef.current = blob
          setPreviewUrl(URL.createObjectURL(blob))
          setPhase('preview')
        }, 500)
        return
      }
      setCount(n)
      setTimeout(() => step(n - 1), 900)
    }
    setTimeout(() => step(2), 900)
  }

  const retake = () => {
    capturedBlobRef.current = null
    setPreviewUrl(null)
    setPhase('idle')
  }

  const usePhoto = async () => {
    const blob = capturedBlobRef.current
    if (!blob || !token) return
    setPhase('uploading')
    setError(null)
    try {
      const result = isTogether
        ? await boothApi.shootTogether(token, slotIndex, blob)
        : await boothApi.shoot(token, slotIndex, blob)
      navigate(result.status === 'completed' || result.is_roll_dispensed ? '/strip' : '/waiting')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload the photo. Try again.')
      setPhase('preview')
    }
  }

  const grade = LOOKS_METADATA[look]?.filter ?? LOOKS_METADATA.Sepia.filter

  const myBox = (
    <div
      style={{
        width: '100%',
        aspectRatio: '3 / 2',
        position: 'relative',
        overflow: 'hidden',
        filter: grade,
        background: '#000',
        border: '3px solid rgba(240,227,200,.85)',
        borderRadius: 4,
      }}
    >
      <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
      {(phase === 'preview' || phase === 'uploading') && previewUrl && (
        <img src={previewUrl} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
      <div style={{ position: 'absolute', bottom: 8, left: 8, font: "700 8.5px Archivo", letterSpacing: '.18em', textTransform: 'uppercase', color: '#2A1512', background: '#E8B65A', padding: '3px 6px', borderRadius: 2 }}>
        {isTogether ? 'both of you' : 'your seat'}
      </div>
      {!ready && !cameraError && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 12, color: 'rgba(240,227,200,.6)', animation: 'waitPulse 2.4s ease-in-out infinite' }}>
          Starting camera…
        </div>
      )}
      {cameraError && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#E8879A', padding: 16, textAlign: 'center' }}>
          {cameraError}
          <button
            onClick={retryCamera}
            style={{
              background: 'transparent',
              border: '1px solid rgba(232,135,154,.5)',
              color: '#E8879A',
              borderRadius: 4,
              padding: '10px 18px',
              font: '700 10.5px Archivo',
              letterSpacing: '.14em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      )}

      {phase === 'counting' && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(18,8,7,.55)', display: 'grid', placeItems: 'center' }}>
          <div
            key={count}
            style={{
              fontFamily: "'Bodoni Moda', serif",
              fontWeight: 700,
              fontSize: 120,
              color: '#E8B65A',
              textShadow: '0 0 40px rgba(232,182,90,.6)',
              animation: 'tickNum .9s ease both',
            }}
          >
            {count}
          </div>
        </div>
      )}
      {phase === 'flashing' && <div style={{ position: 'absolute', inset: 0, background: '#FFF6E4', animation: 'flashPop .5s ease-out both' }} />}
      {phase === 'uploading' && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(18,8,7,.7)', display: 'grid', placeItems: 'center', fontSize: 12, color: 'rgba(240,227,200,.8)' }}>
          Developing…
        </div>
      )}
    </div>
  )

  const theirBox = (
    <div
      style={{
        width: '100%',
        aspectRatio: '3 / 2',
        position: 'relative',
        overflow: 'hidden',
        filter: grade,
        background: '#180D0B',
        border: '3px solid rgba(240,227,200,.4)',
        borderRadius: 4,
      }}
    >
      {exposure?.partner_photo_url ? (
        <img src={exposure.partner_photo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 16, boxSizing: 'border-box', textAlign: 'center' }}>
          <div style={{ animation: 'waitPulse 2.4s ease-in-out infinite' }}>
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontSize: 28, lineHeight: 1, color: 'rgba(240,227,200,.5)' }}>◎</div>
            <div style={{ font: "600 10px/1.5 Archivo", letterSpacing: '.16em', textTransform: 'uppercase', color: 'rgba(240,227,200,.45)', marginTop: 10 }}>
              Their seat empty
            </div>
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 8, left: 8, font: "700 8.5px Archivo", letterSpacing: '.18em', textTransform: 'uppercase', color: 'rgba(240,227,200,.7)', background: 'rgba(0,0,0,.5)', padding: '3px 6px', borderRadius: 2 }}>
        their seat
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100svh', background: '#120807', position: 'relative', display: 'flex', flexDirection: 'column', color: '#F0E3C8', fontFamily: 'Archivo, system-ui, sans-serif' }}>
      {/* Atmosphere: a warm wash up top and film-sprocket edge bars down
          both sides, like the walls of an actual booth rather than a bare
          screen. */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 150, background: 'linear-gradient(180deg,#6B1D24,transparent)', opacity: 0.75, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: 18, background: 'repeating-linear-gradient(90deg,#3E1016 0px,#7A2029 9px,#3E1016 18px)', opacity: 0.9, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 18, background: 'repeating-linear-gradient(90deg,#3E1016 0px,#7A2029 9px,#3E1016 18px)', opacity: 0.9, pointerEvents: 'none' }} />

      <div style={{ position: 'relative', padding: '52px 24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <IconButton onClick={() => navigate('/today')} style={{ background: 'rgba(0,0,0,.45)' }}>✕</IconButton>
        <div style={{ textAlign: 'center' }}>
          <div style={{ font: "700 11px Archivo", letterSpacing: '.2em', textTransform: 'uppercase' }}>
            {exposure?.label ?? '…'} exposure
          </div>
          <div style={{ font: "600 9.5px Archivo", letterSpacing: '.18em', textTransform: 'uppercase', color: '#E8B65A', marginTop: 5 }}>
            {isTogether ? 'shooting together' : exposure?.closes_in}
          </div>
        </div>
        <div style={{ width: 44 }} />
      </div>

      <div style={{ position: 'relative', margin: '20px 24px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <BulbRow />
        {isTogether ? (
          myBox
        ) : mineOnTop ? (
          <>
            {myBox}
            {theirBox}
          </>
        ) : (
          <>
            {theirBox}
            {myBox}
          </>
        )}

        <div style={{ textAlign: 'center', font: "600 9.5px Archivo", letterSpacing: '.2em', textTransform: 'uppercase', color: 'rgba(240,227,200,.4)' }}>
          {look} · frame {slotIndex + 1} of 4
        </div>
      </div>

      {error && <p style={{ textAlign: 'center', color: '#E8879A', fontSize: 12.5, margin: '10px 24px 0' }}>{error}</p>}

      <div style={{ flex: 1 }} />
      <div style={{ padding: '0 24px 46px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        {phase === 'preview' || phase === 'uploading' ? (
          <>
            <button
              onClick={retake}
              disabled={phase === 'uploading'}
              style={{
                flex: 1,
                background: 'transparent',
                border: '1px solid rgba(240,227,200,.3)',
                color: '#F0E3C8',
                borderRadius: 4,
                padding: 15,
                font: "700 11px Archivo",
                letterSpacing: '.16em',
                textTransform: 'uppercase',
                cursor: phase === 'uploading' ? 'default' : 'pointer',
                opacity: phase === 'uploading' ? 0.5 : 1,
              }}
            >
              Retake
            </button>
            <button
              onClick={usePhoto}
              disabled={phase === 'uploading'}
              style={{
                flex: 1,
                background: 'linear-gradient(180deg,#E8B65A,#A9741F)',
                color: '#2A1512',
                border: 0,
                borderRadius: 4,
                padding: 15,
                font: "700 11px Archivo",
                letterSpacing: '.16em',
                textTransform: 'uppercase',
                cursor: phase === 'uploading' ? 'wait' : 'pointer',
                opacity: phase === 'uploading' ? 0.7 : 1,
              }}
            >
              {phase === 'uploading' ? 'Developing…' : 'Use this photo'}
            </button>
          </>
        ) : (
          <button
            onClick={shoot}
            disabled={!ready || phase !== 'idle'}
            style={{
              width: 78,
              height: 78,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 38% 32%,#F2E0B4,#C08A2E 55%,#7A4E12)',
              border: 0,
              cursor: !ready || phase !== 'idle' ? 'default' : 'pointer',
              opacity: !ready || phase !== 'idle' ? 0.5 : 1,
              boxShadow: '0 0 0 6px rgba(240,227,200,.1), 0 0 34px rgba(232,182,90,.45), inset 0 -3px 8px rgba(0,0,0,.4)',
            }}
          />
        )}
      </div>
    </div>
  )
}

export default Capture
