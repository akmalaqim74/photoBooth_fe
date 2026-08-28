import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { boothApi } from '../api/booth.api'
import { usePolling } from '../hooks/usePolling'
import { FilmFrame } from '../components/FilmFrame'
import { FilmTray } from '../components/FilmTray'
import { BulbRow, ErrorScreen, GhostButton, LoadingScreen, TabBar } from '../components/ui'
import type { TodayRollState } from '../types/domain'
import type { ValidLook, ValidPaper, ValidStickerSet } from '../constants/theme'

const formatRollDate = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00`)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getDate())} · ${pad(d.getMonth() + 1)} · ${String(d.getFullYear()).slice(2)}`
}

function Today() {
  const navigate = useNavigate()
  const { token, user } = useSessionStore()
  const [state, setState] = useState<TodayRollState | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    try {
      const result = await boothApi.today(token)
      setState(result)
      setError(null)
    } catch {
      setError('Could not load today\'s roll.')
    }
  }, [token])

  useEffect(() => {
    if (!user?.couple_id) navigate('/pair', { replace: true })
  }, [user, navigate])

  usePolling(load, 8000, !!token && !!user?.couple_id)

  const goCta = () => {
    if (!state) return
    const allShot = state.exposures.every((e) => e.has_my_photo)
    if (allShot) return navigate('/strip')
    if (!state.first_shot_user_id) return navigate('/pick')
    const nextSlot = state.exposures.find((e) => !e.has_my_photo)?.slot_index ?? 0
    navigate(`/capture?slot=${nextSlot}`)
  }

  if (error) return <ErrorScreen message={error} onRetry={load} />
  if (!state) return <LoadingScreen label="Getting today's roll…" />

  const exposuresLeft = state.exposures.filter((e) => !e.has_my_photo).length
  // Seat A is always on the left, seat B always on the right -- fixed
  // regardless of who's currently logged in, so the strip looks the same
  // physical object to both partners rather than rearranging per viewer.
  const mineOnLeft = user?.seat === 'A'
  const myName = user?.display_name ?? 'You'
  const partnerName = state.partner_info?.display_name ?? '…'
  const leftName = mineOnLeft ? myName : partnerName
  const rightName = mineOnLeft ? partnerName : myName

  return (
    <div style={{ minHeight: '100svh', background: 'linear-gradient(180deg,#26120F,#1A0D0B)', paddingBottom: 108, boxSizing: 'border-box' }}>
      <div
        style={{
          padding: '52px 20px 18px',
          background: 'linear-gradient(180deg,#6B1D24,#4A151B)',
          borderBottom: '2px solid #C08A2E',
          color: '#F0E3C8',
          fontFamily: 'Archivo, system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ font: "700 9.5px/1 Archivo", letterSpacing: '.24em', textTransform: 'uppercase', color: '#E8B65A' }}>
              Roll no. {state.roll_number}
            </div>
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 29, lineHeight: 1.08, marginTop: 8 }}>
              {exposuresLeft === 0 ? 'All exposures printed' : `${exposuresLeft} exposure${exposuresLeft === 1 ? '' : 's'} left today`}
            </div>
          </div>
          <div style={{ textAlign: 'right', flex: 'none' }}>
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 34, lineHeight: 1, color: '#E8B65A' }}>
              {state.streak_days}
            </div>
            <div style={{ font: "600 8.5px Archivo", letterSpacing: '.18em', textTransform: 'uppercase', opacity: 0.6, marginTop: 3 }}>
              day streak
            </div>
          </div>
        </div>
        <BulbRow />
      </div>

      <div style={{ padding: '22px 20px 0' }}>
        <FilmTray
          paper={state.paper as ValidPaper}
          footerLeft={`${leftName} & ${rightName}`}
          footerRight={formatRollDate(state.roll_date)}
        >
          {state.exposures.map((exp, i) => (
            <FilmFrame
              key={exp.slot_index}
              label={exp.label}
              window={exp.window}
              myPhotoUrl={exp.my_photo_url}
              partnerPhotoUrl={exp.partner_photo_url}
              hasMyPhoto={exp.has_my_photo}
              hasPartnerPhoto={exp.has_partner_photo}
              mineOnLeft={mineOnLeft}
              isLive={exp.is_live}
              look={state.look as ValidLook}
              paper={state.paper as ValidPaper}
              stickerSet={state.sticker_set as ValidStickerSet}
              stickerIndex={i}
              onClick={() => {
                if (exp.has_my_photo && state.exposures.every((e) => e.has_my_photo)) navigate('/strip')
              }}
            />
          ))}
        </FilmTray>
      </div>

      {state.partner_info && (
        <div
          style={{
            margin: '20px 20px 0',
            borderTop: '1px solid rgba(240,227,200,.12)',
            paddingTop: 14,
            fontSize: 12.5,
            lineHeight: 1.45,
            color: 'rgba(240,227,200,.55)',
            fontFamily: 'Archivo, system-ui, sans-serif',
          }}
        >
          {state.partner_info.display_name} is{' '}
          <strong style={{ color: '#E8B65A', fontWeight: 600 }}>
            {Math.abs(state.partner_info.timezone_offset_hours)} hours {state.partner_info.timezone_offset_hours >= 0 ? 'ahead' : 'behind'}
          </strong>
          .
        </div>
      )}

      <div style={{ padding: '24px 20px 0' }}>
        <button
          onClick={goCta}
          style={{
            width: '100%',
            background: 'linear-gradient(180deg,#E8B65A,#A9741F)',
            color: '#2A1512',
            border: 0,
            borderRadius: 4,
            padding: 16,
            font: "700 12px Archivo",
            letterSpacing: '.2em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5), 0 8px 24px rgba(232,182,90,.25)',
          }}
        >
          {state.cta_label}
        </button>
        <div style={{ textAlign: 'center', fontSize: 11.5, color: 'rgba(240,227,200,.45)', marginTop: 9 }}>{state.cta_hint}</div>
        <div style={{ textAlign: 'center' }}>
          <GhostButton onClick={() => navigate('/pick')} style={{ marginTop: 2 }}>
            Change look
          </GhostButton>
        </div>
      </div>

      <TabBar active="today" onNavigate={(tab) => navigate(tab === 'today' ? '/today' : `/${tab}`)} />
    </div>
  )
}

export default Today
