import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { boothApi } from '../api/booth.api'
import { archiveApi } from '../api/archive.api'
import { PAPERS_METADATA, type ValidLook, type ValidPaper, type ValidStickerSet } from '../constants/theme'
import { FilmFrame } from '../components/FilmFrame'
import { SecondaryButton } from '../components/ui'
import type { DispensedStrip } from '../types/domain'

const downloadImage = async (url: string, filename: string) => {
  const response = await fetch(url)
  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = objectUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(objectUrl)
}

function Strip() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const rollId = params.get('roll') ?? undefined
  const { token, user } = useSessionStore()
  const [strip, setStrip] = useState<DispensedStrip | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!token) return
    const load = rollId ? archiveApi.stripDetails(token, rollId) : boothApi.strip(token)
    load.then(setStrip)
  }, [token, rollId])

  const toggleFavorite = async () => {
    if (!token || !strip) return
    setBusy(true)
    try {
      const next = !strip.is_kept_for_zine
      await archiveApi.toggleZine(token, strip.roll_id, next)
      setStrip({ ...strip, is_kept_for_zine: next })
    } finally {
      setBusy(false)
    }
  }

  const share = async () => {
    if (!strip) return
    const text = `${strip.couple_name} · roll ${strip.roll_number}`
    if (navigator.share) {
      await navigator.share({ title: 'Halfsies', text }).catch(() => {})
    } else {
      await navigator.clipboard.writeText(text).catch(() => {})
    }
  }

  const download = async () => {
    if (!strip) return
    setBusy(true)
    try {
      for (const frame of strip.frames) {
        if (frame.user_a_photo_url) await downloadImage(frame.user_a_photo_url, `roll-${strip.roll_number}-slot-${frame.slot_index}-a.jpg`)
        if (frame.user_b_photo_url) await downloadImage(frame.user_b_photo_url, `roll-${strip.roll_number}-slot-${frame.slot_index}-b.jpg`)
      }
    } finally {
      setBusy(false)
    }
  }

  if (!strip) {
    return (
      <main style={{ minHeight: '100svh', background: '#150B09', color: 'rgba(240,227,200,.6)', padding: 52, fontFamily: 'Archivo' }}>
        Loading strip…
      </main>
    )
  }

  const P = PAPERS_METADATA[strip.paper as ValidPaper] ?? PAPERS_METADATA.Blush
  // `/booth/strip` and `/archive/strip/:rollId` return raw seat-A/seat-B data
  // (unlike `/booth/today`, which the backend already personalizes per
  // viewer) -- so "mine" has to be resolved here, relative to who's logged
  // in, or whichever account is seat B would see seat A's photo labeled as
  // their own.
  const isSeatA = user?.id === strip.user_a.id

  return (
    <main
      style={{
        minHeight: '100svh',
        background: 'linear-gradient(180deg,#3A1015,#150B09 55%)',
        padding: '52px 20px 40px',
        boxSizing: 'border-box',
        color: '#F0E3C8',
        fontFamily: 'Archivo, system-ui, sans-serif',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <SecondaryButton onClick={() => navigate(rollId ? '/archive' : '/today')} style={{ width: 34, height: 34, padding: 0, borderRadius: 4 }}>←</SecondaryButton>
        <div style={{ font: "700 9.5px Archivo", letterSpacing: '.22em', textTransform: 'uppercase', color: '#E8B65A' }}>
          {strip.is_dispensed ? 'Dispensed' : 'In progress'} · {strip.roll_date}
        </div>
        <div style={{ width: 34 }} />
      </div>

      <div style={{ margin: '18px auto 0', width: 270 }}>
        <div style={{ background: P.paper, padding: '10px 9px 12px', boxSizing: 'border-box', boxShadow: '0 22px 44px -14px rgba(0,0,0,.75)' }}>
          <div style={{ fontSize: 8, letterSpacing: '.34em', lineHeight: 1, color: P.accent, opacity: 0.75, textAlign: 'center', paddingBottom: 8, overflow: 'hidden', whiteSpace: 'nowrap' }}>
            {P.motif}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {strip.frames.map((frame, i) => {
              const myPhotoUrl = isSeatA ? frame.user_a_photo_url : frame.user_b_photo_url
              const partnerPhotoUrl = isSeatA ? frame.user_b_photo_url : frame.user_a_photo_url
              return (
                <FilmFrame
                  key={frame.slot_index}
                  label={frame.label}
                  myPhotoUrl={myPhotoUrl}
                  partnerPhotoUrl={partnerPhotoUrl}
                  hasMyPhoto={Boolean(myPhotoUrl)}
                  hasPartnerPhoto={Boolean(partnerPhotoUrl)}
                  look={strip.look as ValidLook}
                  paper={strip.paper as ValidPaper}
                  stickerSet={strip.sticker_set as ValidStickerSet}
                  stickerIndex={i}
                />
              )
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '9px 3px 0' }}>
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 15, color: P.ink }}>{strip.couple_name} ♥</div>
            <div style={{ font: "600 8px Archivo", letterSpacing: '.16em', textTransform: 'uppercase', color: P.ink, opacity: 0.55 }}>roll {strip.roll_number}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 9, marginTop: 26 }}>
        <button
          onClick={share}
          style={{ flex: 1, background: 'linear-gradient(180deg,#E8B65A,#A9741F)', color: '#2A1512', border: 0, borderRadius: 4, padding: 15, font: "700 11px Archivo", letterSpacing: '.18em', textTransform: 'uppercase', cursor: 'pointer' }}
        >
          Share strip
        </button>
        <button onClick={download} disabled={busy} style={pillBtn}>↓</button>
        <button onClick={toggleFavorite} disabled={busy} style={{ ...pillBtn, color: strip.is_kept_for_zine ? '#E8B65A' : '#F0E3C8' }}>
          {strip.is_kept_for_zine ? '♥' : '♡'}
        </button>
      </div>
    </main>
  )
}

const pillBtn: React.CSSProperties = {
  width: 50,
  background: 'transparent',
  border: '1px solid rgba(240,227,200,.28)',
  color: '#F0E3C8',
  borderRadius: 4,
  fontSize: 15,
  cursor: 'pointer',
}

export default Strip
