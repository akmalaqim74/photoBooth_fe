import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '../state/session'
import { boothApi } from '../api/booth.api'
import { LOOKS_METADATA, PAPERS_METADATA, STICKERS_METADATA, VALID_LOOKS, VALID_PAPERS, VALID_STICKER_SETS, type ValidLook, type ValidPaper, type ValidStickerSet } from '../constants/theme'
import { EyebrowLabel, PrimaryButton, SecondaryButton } from '../components/ui'

function PickLook() {
  const navigate = useNavigate()
  const { token } = useSessionStore()
  const [look, setLook] = useState<ValidLook>('Sepia')
  const [paper, setPaper] = useState<ValidPaper>('Blush')
  const [stickerSet, setStickerSet] = useState<ValidStickerSet>('Love')
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!token) return
    let cancelled = false

    boothApi.today(token).then((state) => {
      // Guards against React StrictMode's double-invoke (and any real
      // out-of-order response) clobbering a look/paper/sticker choice the
      // user already made while this request was in flight.
      if (cancelled) return

      setLook(state.look as ValidLook)
      setPaper(state.paper as ValidPaper)
      setStickerSet(state.sticker_set as ValidStickerSet)
      setLoaded(true)
      if (!state.can_customize_theme) {
        const nextSlot = state.exposures.find((e) => !e.has_my_photo)?.slot_index ?? 0
        navigate(`/capture?slot=${nextSlot}`, { replace: true })
      }
    })

    return () => {
      cancelled = true
    }
  }, [token, navigate])

  const submit = async () => {
    if (!token) return
    setBusy(true)
    try {
      const state = await boothApi.updateTheme(token, { look, paper, sticker_set: stickerSet })
      const nextSlot = state.exposures.find((e) => !e.has_my_photo)?.slot_index ?? 0
      navigate(`/capture?slot=${nextSlot}`)
    } finally {
      setBusy(false)
    }
  }

  if (!loaded) {
    return (
      <main style={{ minHeight: '100svh', background: '#1C0F0D', color: 'rgba(240,227,200,.6)', padding: 52, fontFamily: 'Archivo' }}>
        Loading…
      </main>
    )
  }

  return (
    <main style={{ minHeight: '100svh', background: '#1C0F0D', padding: '52px 20px 32px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', color: '#F0E3C8', fontFamily: 'Archivo, system-ui, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <SecondaryButton onClick={() => navigate('/today')} style={{ width: 34, height: 34, padding: 0, borderRadius: 4 }}>←</SecondaryButton>
        <EyebrowLabel>Step 01 · pick your look</EyebrowLabel>
        <div style={{ width: 34 }} />
      </div>

      <h2 style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 32, lineHeight: 1.05, margin: '18px 0 6px' }}>Load the film.</h2>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'rgba(240,227,200,.5)' }}>Whoever shoots first sets the roll for the whole strip.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11, marginTop: 20 }}>
        {VALID_LOOKS.map((name) => {
          const l = LOOKS_METADATA[name]
          const on = look === name
          return (
            <button
              key={name}
              onClick={() => setLook(name)}
              style={{
                textAlign: 'left', background: 'transparent', color: '#F0E3C8', cursor: 'pointer', padding: 9, borderRadius: 4,
                border: `1px solid ${on ? '#C08A2E' : 'rgba(240,227,200,.16)'}`,
                boxShadow: on ? '0 0 0 1px #C08A2E inset' : 'none',
              }}
            >
              <div style={{ height: 62, borderRadius: 2, background: l.sw }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 10 }}>
                <div style={{ font: "600 13px/1 Archivo" }}>{name}</div>
                <div style={{ font: "600 8.5px Archivo", letterSpacing: '.14em', textTransform: 'uppercase', color: '#C08A2E' }}>{l.iso}</div>
              </div>
              <div style={{ fontSize: 11.5, lineHeight: 1.35, color: 'rgba(240,227,200,.45)', marginTop: 4, textAlign: 'left' }}>{l.blurb}</div>
            </button>
          )
        })}
      </div>

      <div style={{ font: "700 9.5px Archivo", letterSpacing: '.22em', textTransform: 'uppercase', color: '#C08A2E', marginTop: 22 }}>Paper &amp; backdrop</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9, marginTop: 11 }}>
        {VALID_PAPERS.map((name) => {
          const p = PAPERS_METADATA[name]
          const on = paper === name
          return (
            <button
              key={name}
              onClick={() => setPaper(name)}
              style={{
                display: 'flex', alignItems: 'center', gap: 9, textAlign: 'left', background: 'transparent', color: '#F0E3C8', cursor: 'pointer', padding: 8, borderRadius: 4,
                border: `1px solid ${on ? '#C08A2E' : 'rgba(240,227,200,.16)'}`,
              }}
            >
              <div style={{ width: 26, height: 34, flex: 'none', borderRadius: 2, background: p.paper, display: 'grid', placeItems: 'center', fontSize: 9, color: p.accent }}>♥</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ font: "600 12.5px/1 Archivo" }}>{name}</div>
                <div style={{ fontSize: 10.5, lineHeight: 1.3, color: 'rgba(240,227,200,.42)', marginTop: 4 }}>{p.label}</div>
              </div>
            </button>
          )
        })}
      </div>

      <div style={{ font: "700 9.5px Archivo", letterSpacing: '.22em', textTransform: 'uppercase', color: '#C08A2E', marginTop: 20 }}>Stickers</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginTop: 11 }}>
        {VALID_STICKER_SETS.map((name) => {
          const on = stickerSet === name
          return (
            <button
              key={name}
              onClick={() => setStickerSet(name)}
              style={{
                display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-start', textAlign: 'left', background: 'transparent', color: '#F0E3C8', cursor: 'pointer', padding: 9, borderRadius: 4,
                border: `1px solid ${on ? '#C08A2E' : 'rgba(240,227,200,.16)'}`,
              }}
            >
              <div style={{ fontSize: 15, letterSpacing: '.14em', color: on ? '#E8B65A' : 'rgba(240,227,200,.5)' }}>{STICKERS_METADATA[name].join(' ')}</div>
              <div style={{ font: "600 10px/1 Archivo", letterSpacing: '.1em' }}>{name}</div>
            </button>
          )
        })}
      </div>

      <div style={{ flex: 1 }} />
      <PrimaryButton onClick={submit} disabled={busy} style={{ marginTop: 20 }}>
        {busy ? 'Loading…' : `Load ${look} on ${paper}`}
      </PrimaryButton>
    </main>
  )
}

export default PickLook
