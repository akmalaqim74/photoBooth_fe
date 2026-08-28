import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { boothApi } from '../api/booth.api'
import { archiveApi } from '../api/archive.api'
import type { ValidLook, ValidPaper, ValidStickerSet } from '../constants/theme'
import { FilmFrame } from '../components/FilmFrame'
import { FilmTray } from '../components/FilmTray'
import { ErrorText, IconButton, LoadingScreen } from '../components/ui'
import { renderStripImage } from '../lib/renderStrip'
import type { DispensedStrip } from '../types/domain'

const downloadBlob = (blob: Blob, filename: string): void => {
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
  const [busy, setBusy] = useState<'download' | 'share' | 'favorite' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    const load = rollId ? archiveApi.stripDetails(token, rollId) : boothApi.strip(token)
    load.then(setStrip)
  }, [token, rollId])

  const toggleFavorite = async () => {
    if (!token || !strip) return
    setBusy('favorite')
    try {
      const next = !strip.is_kept_for_zine
      await archiveApi.toggleZine(token, strip.roll_id, next)
      setStrip({ ...strip, is_kept_for_zine: next })
    } finally {
      setBusy(null)
    }
  }

  const share = async () => {
    if (!strip) return
    setBusy('share')
    setActionError(null)
    try {
      const blob = await renderStripImage(strip)
      const file = new File([blob], `halfsies-roll-${strip.roll_number}.png`, { type: 'image/png' })

      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Halfsies', text: `${strip.couple_name} · roll ${strip.roll_number}` })
      } else {
        // No file-sharing support (or no Web Share API at all) -- fall back
        // to a plain download so the user still ends up with the strip.
        downloadBlob(blob, `halfsies-roll-${strip.roll_number}.png`)
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return // user cancelled the share sheet
      setActionError('Could not prepare the strip to share. Try again.')
    } finally {
      setBusy(null)
    }
  }

  const download = async () => {
    if (!strip) return
    setBusy('download')
    setActionError(null)
    try {
      const blob = await renderStripImage(strip)
      downloadBlob(blob, `halfsies-roll-${strip.roll_number}.png`)
    } catch {
      setActionError('Could not prepare the strip to download. Try again.')
    } finally {
      setBusy(null)
    }
  }

  if (!strip) {
    return <LoadingScreen label="Loading strip…" background="#150B09" />
  }

  // Seat A always renders on the left, seat B always on the right -- fixed,
  // regardless of who's viewing, so the strip reads as one physical object
  // rather than rearranging itself per account. `mineOnLeft` here just tells
  // FilmFrame which of myPhotoUrl/partnerPhotoUrl corresponds to "left".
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
        <IconButton onClick={() => navigate(rollId ? '/archive' : '/today')}>←</IconButton>
        <div style={{ font: "700 9.5px Archivo", letterSpacing: '.22em', textTransform: 'uppercase', color: '#E8B65A' }}>
          {strip.is_dispensed ? 'Dispensed' : 'In progress'} · {strip.roll_date}
        </div>
        <div style={{ width: 44 }} />
      </div>

      <div style={{ margin: '18px auto 0', width: 270, paddingTop: 6 }}>
        {/* The slot the strip "emerges from" -- purely decorative, but it's
            what sells the idea that this just physically dropped out of a
            machine rather than simply appearing on screen. */}
        <div style={{ height: 14, background: 'linear-gradient(180deg,#0C0605,#1C0F0D)', borderRadius: 2, boxShadow: '0 2px 10px rgba(0,0,0,.8) inset' }} />
        <div style={{ animation: 'dispense 1.1s cubic-bezier(.2,.9,.25,1) both' }}>
          <FilmTray
            paper={strip.paper as ValidPaper}
            footerLeft={strip.couple_name}
            footerRight={`roll ${strip.roll_number} · ${strip.look}`}
          >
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
                  mineOnLeft={isSeatA}
                  look={strip.look as ValidLook}
                  paper={strip.paper as ValidPaper}
                  stickerSet={strip.sticker_set as ValidStickerSet}
                  stickerIndex={i}
                />
              )
            })}
          </FilmTray>
        </div>
      </div>

      {actionError && <div style={{ textAlign: 'center' }}><ErrorText>{actionError}</ErrorText></div>}

      <div style={{ display: 'flex', gap: 9, marginTop: 26 }}>
        <button
          onClick={share}
          disabled={busy !== null}
          style={{
            flex: 1,
            background: 'linear-gradient(180deg,#E8B65A,#A9741F)',
            color: '#2A1512',
            border: 0,
            borderRadius: 4,
            padding: 15,
            font: "700 11px Archivo",
            letterSpacing: '.18em',
            textTransform: 'uppercase',
            cursor: busy !== null ? 'wait' : 'pointer',
            opacity: busy !== null && busy !== 'share' ? 0.5 : 1,
          }}
        >
          {busy === 'share' ? 'Preparing…' : 'Share strip'}
        </button>
        <IconButton onClick={download} disabled={busy !== null} style={{ opacity: busy !== null && busy !== 'download' ? 0.5 : 1 }}>
          {busy === 'download' ? '…' : '↓'}
        </IconButton>
        <IconButton
          onClick={toggleFavorite}
          disabled={busy !== null}
          style={{ color: strip.is_kept_for_zine ? '#E8B65A' : '#F0E3C8', opacity: busy !== null && busy !== 'favorite' ? 0.5 : 1 }}
        >
          {strip.is_kept_for_zine ? '♥' : '♡'}
        </IconButton>
      </div>
    </main>
  )
}

export default Strip
