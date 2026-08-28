import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { archiveApi } from '../api/archive.api'
import { ErrorScreen, IconButton, LoadingScreen, TabBar } from '../components/ui'
import type { ArchiveMonthOverview } from '../types/domain'

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const dayColor = (status: string): string => {
  if (status === 'complete') return '#A9743F'
  if (status === 'half') return '#8E7A5A'
  if (status === 'missed') return 'rgba(240,227,200,.16)'
  return 'rgba(240,227,200,.08)'
}

function Archive() {
  const navigate = useNavigate()
  const { token } = useSessionStore()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [data, setData] = useState<ArchiveMonthOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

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
          <IconButton onClick={() => shiftMonth(-1)} style={{ width: 44, height: 44 }}>‹</IconButton>
          <IconButton onClick={() => shiftMonth(1)} style={{ width: 44, height: 44 }}>›</IconButton>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginTop: 12, font: "600 10px Archivo", letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(240,227,200,.42)' }}>
        <span>{data.total_complete} complete</span>
        <span>{data.total_half} half</span>
        <span>{data.total_missed} missed</span>
      </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginTop: 20 }}>
            {data.days.map((d) => (
              <button
                key={d.date}
                onClick={() => d.roll_id && navigate(`/strip?roll=${d.roll_id}`)}
                disabled={!d.roll_id}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, background: 'transparent',
                  border: `1px solid rgba(240,227,200,${d.status === 'complete' ? '.22' : '.08'})`,
                  borderRadius: 3, padding: '7px 6px', cursor: d.roll_id ? 'pointer' : 'default',
                }}
              >
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} style={{ height: 7, background: d.completed_frames_count > i ? dayColor(d.status) : 'rgba(240,227,200,.08)' }} />
                  ))}
                </div>
                <div style={{ font: "600 9px Archivo", letterSpacing: '.1em', color: `rgba(240,227,200,${d.status === 'complete' ? '.6' : '.3'})` }}>
                  {d.day_number}
                </div>
              </button>
            ))}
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

export default Archive
