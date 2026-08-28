import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { archiveApi } from '../api/archive.api'
import { renderStripImage } from '../lib/renderStrip'
import { downloadBlob } from '../lib/downloadBlob'
import { LOOKS_METADATA, type ValidLook } from '../constants/theme'
import { ErrorScreen, ErrorText, LoadingScreen, TabBar } from '../components/ui'
import type { ArchiveMonthOverview } from '../types/domain'

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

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

  const shareDay = async (e: React.MouseEvent, date: string, rollId: string) => {
    e.stopPropagation()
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 20 }}>
        {data.days.map((d) => {
          const filter = d.look ? (LOOKS_METADATA[d.look as ValidLook]?.filter ?? 'none') : 'none'
          const hasAnyPhoto = d.frames.some((f) => f.user_a_photo_url || f.user_b_photo_url)
          return (
            <button
              key={d.date}
              onClick={() => d.roll_id && navigate(`/strip?roll=${d.roll_id}`)}
              disabled={!d.roll_id}
              style={{
                position: 'relative',
                aspectRatio: '1 / 1',
                background: '#150B09',
                border: `1px solid ${d.status === 'complete' ? 'rgba(232,182,90,.5)' : 'rgba(240,227,200,.1)'}`,
                borderRadius: 4,
                overflow: 'hidden',
                padding: 0,
                cursor: d.roll_id ? 'pointer' : 'default',
              }}
            >
              {hasAnyPhoto ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gridTemplateRows: '1fr 1fr',
                    gap: 1,
                    background: '#0C0605',
                    filter,
                  }}
                >
                  {d.frames.map((f) => (
                    <div key={f.slot_index} style={{ position: 'relative', overflow: 'hidden' }}>
                      {f.user_a_photo_url ? (
                        <img
                          src={f.user_a_photo_url}
                          alt=""
                          style={{ position: 'absolute', left: 0, top: 0, width: '50%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ position: 'absolute', left: 0, top: 0, width: '50%', height: '100%', background: 'rgba(240,227,200,.04)' }} />
                      )}
                      {f.user_b_photo_url ? (
                        <img
                          src={f.user_b_photo_url}
                          alt=""
                          style={{ position: 'absolute', right: 0, top: 0, width: '50%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ position: 'absolute', right: 0, top: 0, width: '50%', height: '100%', background: 'rgba(240,227,200,.04)' }} />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'grid',
                    placeItems: 'center',
                    background: d.status === 'missed' ? 'rgba(240,227,200,.03)' : 'transparent',
                  }}
                />
              )}

              <div
                style={{
                  position: 'absolute',
                  top: 4,
                  left: 5,
                  font: "700 9.5px Archivo",
                  color: hasAnyPhoto ? '#F0E3C8' : 'rgba(240,227,200,.4)',
                  textShadow: hasAnyPhoto ? '0 1px 3px rgba(0,0,0,.7)' : 'none',
                }}
              >
                {d.day_number}
              </div>

              {d.status !== 'empty' && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 5,
                    left: 5,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: statusColor(d.status),
                    boxShadow: d.status === 'complete' ? '0 0 4px rgba(232,182,90,.8)' : 'none',
                  }}
                />
              )}

              {d.roll_id && (
                <div
                  onClick={(e) => shareDay(e, d.date, d.roll_id!)}
                  role="button"
                  style={{
                    position: 'absolute',
                    bottom: 4,
                    right: 4,
                    width: 22,
                    height: 22,
                    borderRadius: 4,
                    background: 'rgba(18,8,7,.75)',
                    backdropFilter: 'blur(4px)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 11,
                    color: '#F0E3C8',
                    opacity: sharingDate === d.date ? 0.6 : 1,
                  }}
                >
                  {sharingDate === d.date ? '…' : '↗'}
                </div>
              )}
            </button>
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
