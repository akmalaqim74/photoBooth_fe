import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { pairApi } from '../api/pair.api'
import { statsApi } from '../api/stats.api'
import { ErrorScreen, LoadingScreen, TabBar } from '../components/ui'
import type { CoupleSummary, RelationshipStats } from '../types/domain'

function Us() {
  const navigate = useNavigate()
  const { token } = useSessionStore()
  const [couple, setCouple] = useState<CoupleSummary | null>(null)
  const [stats, setStats] = useState<RelationshipStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!token) return
    setError(null)
    Promise.all([pairApi.status(token), statsApi.us(token)])
      .then(([s, st]) => {
        setCouple(s.couple)
        setStats(st)
      })
      .catch(() => setError('Could not load your stats.'))
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  if (error) return <ErrorScreen message={error} onRetry={load} />
  if (!couple || !stats) return <LoadingScreen label="Loading…" />

  const statTiles = [
    { value: stats.frames_together, label: 'frames developed together' },
    { value: `${stats.first_response_rate_percent}%`, label: 'exposures you answered first' },
    { value: `${stats.timezone_gap_hours}h`, label: 'average time-zone gap' },
    { value: stats.zine_strips_count, label: 'strips kept for the zine' },
  ]

  return (
    <div style={{ minHeight: '100svh', background: '#1A0D0B', padding: '52px 20px 108px', boxSizing: 'border-box', color: '#F0E3C8', fontFamily: 'Archivo, system-ui, sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
        <div style={{ display: 'flex', flex: 'none' }}>
          <Avatar name={couple.user_a.display_name} url={couple.user_a.avatar_url} />
          <Avatar name={couple.user_b?.display_name ?? '?'} url={couple.user_b?.avatar_url ?? null} style={{ marginLeft: -13 }} />
        </div>
        <div>
          <div style={{ font: "600 15px/1 Archivo" }}>
            {couple.user_a.display_name} &amp; {couple.user_b?.display_name ?? '…'}
          </div>
          <div style={{ fontSize: 11.5, color: 'rgba(240,227,200,.45)', marginTop: 6, letterSpacing: '.06em' }}>
            since {couple.anniversary_date}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 20,
          border: '1px solid rgba(192,138,46,.4)',
          borderRadius: 4,
          padding: 20,
          background: 'linear-gradient(180deg,rgba(192,138,46,.14),transparent)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 62, lineHeight: 0.9, color: '#E8B65A' }}>{stats.streak_days}</div>
          <div style={{ font: "600 9.5px Archivo", letterSpacing: '.2em', textTransform: 'uppercase', color: 'rgba(240,227,200,.5)', marginTop: 9 }}>day streak</div>
        </div>
        <div style={{ display: 'flex', gap: 5, alignItems: 'flex-end', height: 66 }}>
          {stats.week_bars.map((b, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 7, height: Math.max(4, b.count * 12), background: b.is_active ? '#E8B65A' : 'rgba(240,227,200,.22)' }} />
              <div style={{ font: "600 8px Archivo", color: 'rgba(240,227,200,.4)' }}>{b.day}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 11 }}>
        {statTiles.map((st, i) => (
          <div key={i} style={{ border: '1px solid rgba(240,227,200,.14)', borderRadius: 4, padding: 15 }}>
            <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 28, lineHeight: 1 }}>{st.value}</div>
            <div style={{ fontSize: 11.5, lineHeight: 1.4, color: 'rgba(240,227,200,.45)', marginTop: 7 }}>{st.label}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 18, font: "700 9.5px Archivo", letterSpacing: '.2em', textTransform: 'uppercase', color: 'rgba(240,227,200,.4)' }}>Exposure habits</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
        {stats.exposure_habits.map((h) => (
          <div key={h.label} style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div style={{ width: 62, fontSize: 12, color: 'rgba(240,227,200,.55)' }}>{h.label}</div>
            <div style={{ flex: 1, height: 3, background: 'rgba(240,227,200,.14)', overflow: 'hidden' }}>
              <div style={{ width: `${h.percentage}%`, height: '100%', background: h.percentage > 80 ? '#E8B65A' : 'rgba(240,227,200,.4)' }} />
            </div>
            <div style={{ font: "600 11px Archivo", width: 34, textAlign: 'right', color: 'rgba(240,227,200,.7)' }}>{h.percentage}%</div>
          </div>
        ))}
      </div>

      <TabBar active="us" onNavigate={(tab) => navigate(`/${tab}`)} />
    </div>
  )
}

function Avatar({ name, url, style }: { name: string; url: string | null; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        width: 46,
        height: 46,
        borderRadius: '50%',
        overflow: 'hidden',
        border: '1px solid rgba(240,227,200,.3)',
        display: 'grid',
        placeItems: 'center',
        background: '#3A1B18',
        fontFamily: "'Bodoni Moda', serif",
        fontSize: 16,
        ...style,
      }}
    >
      {url ? <img src={url} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : name.charAt(0)}
    </div>
  )
}

export default Us
