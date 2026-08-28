import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { archiveApi } from '../api/archive.api'
import { renderStripImage } from '../lib/renderStrip'
import { downloadBlob } from '../lib/downloadBlob'
import type { ValidLook, ValidPaper, ValidStickerSet } from '../constants/theme'
import { FilmFrame } from '../components/FilmFrame'
import { FilmTray } from '../components/FilmTray'
import { ErrorScreen, ErrorText, LoadingScreen, TabBar } from '../components/ui'
import type { ArchiveMonthOverview } from '../types/domain'

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// The drawer tiles are real FilmTray/FilmFrame strips shrunk to fit the
// month grid, not a reinterpretation -- same paper colour, sprockets, seam
// blends and look filter as the full-size Strip screen. FilmFrame is
// authored for a fixed ~270px-wide column (matches Strip.tsx), so the tile
// renders it at full size and scales the whole thing down with a CSS
// transform. The app shell is a fixed 420px width (see index.html), so this
// math is exact rather than a responsive guess.
const COLUMNS = 4
const GRID_GAP = 8
const SHELL_WIDTH = 420
const OUTER_PADDING = 20
const AUTHORED_WIDTH = 270
const AUTHORED_HEIGHT = 552
const CELL_WIDTH = (SHELL_WIDTH - OUTER_PADDING * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS
const STRIP_SCALE = CELL_WIDTH / AUTHORED_WIDTH
const CELL_HEIGHT = AUTHORED_HEIGHT * STRIP_SCALE

const statusColor = (status: string): string => {
  if (status === 'complete') return '#E8B65A'
  if (status === 'half') return '#8E7A5A'
  if (status === 'missed') return 'rgba(240,227,200,.3)'
  return 'transparent'
}

function Archive() {
  const navigate = useNavigate()
  const { token } = useSessionStore()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [data, setData] = useState<ArchiveMonthOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sharingDate, setSharingDate] = useState<string | null>(null)
  const [shareError, setShareError] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!token) return
    setError(null)
    archiveApi.drawer(token, year, month).then(setData).catch(() => setError('Could not load the drawer.'))
  }, [token, year, month])

  useEffect(() => {
    load()
  }, [load])

  const shiftMonth = (delta: number) => {
    let m = month + delta
    let y = year
    if (m < 1) { m = 12; y -= 1 }
    if (m > 12) { m = 1; y += 1 }
    setMonth(m)
    setYear(y)
  }

  const shareDay = async (date: string, rollId: string) => {
    if (!token || sharingDate) return
    setSharingDate(date)
    setShareError(null)
    try {
      const strip = await archiveApi.stripDetails(token, rollId)
      const blob = await renderStripImage(strip)
      const file = new File([blob], `halfsies-roll-${strip.roll_number}.png`, { type: 'image/png' })

      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Halfsies', text: `${strip.couple_name} · roll ${strip.roll_number}` })
      } else {
        downloadBlob(blob, `halfsies-roll-${strip.roll_number}.png`)
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setShareError('Could not share that strip. Try again.')
    } finally {
      setSharingDate(null)
    }
  }

  if (error) return <ErrorScreen message={error} onRetry={load} />
  if (!data) return <LoadingScreen label="Loading the drawer…" />

  return (
    <div style={{ minHeight: '100svh', background: '#1A0D0B', padding: '52px 20px 108px', boxSizing: 'border-box', color: '#F0E3C8', fontFamily: 'Archivo, system-ui, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div style={{ font: "700 9.5px Archivo", letterSpacing: '.22em', textTransform: 'uppercase', color: '#C08A2E' }}>The drawer</div>
          <h2 style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 32, margin: '8px 0 0' }}>
            {MONTH_NAMES[month - 1]}
          </h2>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={() => shiftMonth(-1)} style={navBtn}>‹</button>
          <button onClick={() => shiftMonth(1)} style={navBtn}>›</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginTop: 12, font: "600 10px Archivo", letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(240,227,200,.42)' }}>
        <span>{data.total_complete} complete</span>
        <span>{data.total_half} half</span>
        <span>{data.total_missed} missed</span>
      </div>

      {shareError && <div style={{ marginTop: 8 }}><ErrorText>{shareError}</ErrorText></div>}

      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${COLUMNS},1fr)`, gap: GRID_GAP, marginTop: 20 }}>
        {data.days.map((d) => {
          const hasAnyPhoto = d.frames.some((f) => f.user_a_photo_url || f.user_b_photo_url)
          const navigateToDay = () => d.roll_id && navigate(`/strip?roll=${d.roll_id}`)
          return (
            <div
              key={d.date}
              style={{
                position: 'relative',
                width: CELL_WIDTH,
                height: CELL_HEIGHT,
                background: '#150B09',
                border: `1px solid ${d.status === 'complete' ? 'rgba(232,182,90,.5)' : 'rgba(240,227,200,.1)'}`,
                borderRadius: 4,
                overflow: 'hidden',
              }}
            >
              {hasAnyPhoto ? (
                <div style={{ width: AUTHORED_WIDTH, transform: `scale(${STRIP_SCALE})`, transformOrigin: 'top left' }}>
                  <FilmTray
                    paper={(d.paper as ValidPaper) ?? 'Blush'}
                    footerLeft=""
                    footerRight={d.roll_number ? `roll ${d.roll_number}` : ''}
                  >
                    {d.frames.map((f, i) => (
                      <FilmFrame
                        key={f.slot_index}
                        label={f.label}
                        myPhotoUrl={f.user_a_photo_url}
                        partnerPhotoUrl={f.user_b_photo_url}
                        hasMyPhoto={Boolean(f.user_a_photo_url)}
                        hasPartnerPhoto={Boolean(f.user_b_photo_url)}
                        mineOnLeft
                        look={(d.look as ValidLook) ?? 'Natural'}
                        paper={(d.paper as ValidPaper) ?? 'Blush'}
                        stickerSet={(d.sticker_set as ValidStickerSet) ?? 'Love'}
                        stickerIndex={i}
                        onClick={navigateToDay}
                      />
                    ))}
                  </FilmTray>
                </div>
              ) : (
                <button
                  onClick={navigateToDay}
                  disabled={!d.roll_id}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    border: 0,
                    padding: 0,
                    display: 'grid',
                    placeItems: 'center',
                    background: d.status === 'missed' ? 'rgba(240,227,200,.03)' : 'transparent',
                    cursor: d.roll_id ? 'pointer' : 'default',
                  }}
                />
              )}

              <div
                style={{
                  position: 'absolute',
                  top: 3,
                  left: 4,
                  padding: '1px 4px',
                  borderRadius: 3,
                  background: hasAnyPhoto ? 'rgba(18,8,7,.55)' : 'transparent',
                  font: "700 9px Archivo",
                  color: hasAnyPhoto ? '#F0E3C8' : 'rgba(240,227,200,.4)',
                  pointerEvents: 'none',
                  zIndex: 10,
                }}
              >
                {d.day_number}
              </div>

              {d.status !== 'empty' && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 4,
                    left: 4,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: statusColor(d.status),
                    boxShadow: d.status === 'complete' ? '0 0 4px rgba(232,182,90,.8)' : 'none',
                    pointerEvents: 'none',
                    zIndex: 10,
                  }}
                />
              )}

              {d.roll_id && (
                <button
                  type="button"
                  onClick={() => shareDay(d.date, d.roll_id!)}
                  style={{
                    position: 'absolute',
                    bottom: 3,
                    right: 3,
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    border: 0,
                    background: 'rgba(18,8,7,.7)',
                    backdropFilter: 'blur(4px)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 10,
                    color: '#F0E3C8',
                    opacity: sharingDate === d.date ? 0.6 : 1,
                    zIndex: 10,
                    cursor: 'pointer',
                  }}
                >
                  {sharingDate === d.date ? '…' : '↗'}
                </button>
              )}
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 22, border: '1px solid rgba(192,138,46,.4)', borderRadius: 4, padding: 16, background: 'rgba(192,138,46,.08)' }}>
        <div style={{ font: "700 9.5px Archivo", letterSpacing: '.2em', textTransform: 'uppercase', color: '#E8B65A' }}>Print run</div>
        <div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 9, color: 'rgba(240,227,200,.7)' }}>
          Thirty strips fill one bound roll. You're {data.print_run_current} in — we'll press the physical copy at {data.print_run_target}.
        </div>
        <div style={{ height: 3, background: 'rgba(240,227,200,.15)', marginTop: 14, overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(100, (data.print_run_current / data.print_run_target) * 100)}%`, height: '100%', background: '#E8B65A' }} />
        </div>
      </div>

      <TabBar active="archive" onNavigate={(tab) => navigate(`/${tab}`)} />
    </div>
  )
}

const navBtn: React.CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: 3,
  border: '1px solid rgba(240,227,200,.25)',
  background: 'transparent',
  color: '#F0E3C8',
  cursor: 'pointer',
}

export default Archive
