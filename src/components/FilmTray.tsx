import type { ReactNode } from 'react'
import { PAPERS_METADATA, type ValidPaper } from '../constants/theme'

interface FilmTrayProps {
  paper: ValidPaper
  footerLeft: string
  footerRight: string
  children: ReactNode
}

const sprocketStyle = (ink: string): React.CSSProperties => ({
  width: 7,
  flex: 'none',
  background: `radial-gradient(circle at 50% 6px, ${ink} 2.2px, transparent 2.6px) repeat-y`,
  backgroundSize: '7px 13px',
  opacity: 0.45,
})

/**
 * The physical paper tray that holds the stacked frames -- sprocket-hole
 * columns down both sides, a printed motif border top and bottom, and a
 * footer signed in the couple's name. Shared by Today (the live roll) and
 * Strip (the dispensed roll) so both use the exact same physical object,
 * matching the original design instead of each screen inventing its own
 * simplified card.
 */
export function FilmTray({ paper, footerLeft, footerRight, children }: FilmTrayProps) {
  const P = PAPERS_METADATA[paper] ?? PAPERS_METADATA.Blush

  return (
    <div
      style={{
        width: '100%',
        background: P.paper,
        padding: '10px 9px 12px',
        boxSizing: 'border-box',
        boxShadow: '0 22px 44px -14px rgba(0,0,0,.75), 0 1px 0 rgba(255,255,255,.5) inset',
      }}
    >
      <div
        style={{
          fontSize: 8,
          letterSpacing: '.34em',
          lineHeight: 1,
          color: P.accent,
          opacity: 0.75,
          textAlign: 'center',
          paddingBottom: 8,
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        {P.motif}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <div style={sprocketStyle(P.ink)} />
        <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</div>
        <div style={sprocketStyle(P.ink)} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '9px 3px 0' }}>
        <div style={{ fontFamily: "'Bodoni Moda', serif", fontWeight: 700, fontSize: 15, color: P.ink }}>{footerLeft} ♥</div>
        <div style={{ font: '600 8px Archivo', letterSpacing: '.16em', textTransform: 'uppercase', color: P.ink, opacity: 0.55 }}>{footerRight}</div>
      </div>

      <div
        style={{
          fontSize: 8,
          letterSpacing: '.34em',
          lineHeight: 1,
          color: P.accent,
          opacity: 0.5,
          textAlign: 'center',
          padding: '8px 0 0',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        {P.motif}
      </div>
    </div>
  )
}
