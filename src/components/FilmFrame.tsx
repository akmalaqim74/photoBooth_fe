import { LOOKS_METADATA, PAPERS_METADATA, STICKERS_METADATA, type ValidLook, type ValidPaper, type ValidStickerSet } from '../constants/theme'

// [top%, left%, rotationDeg, sizePx, opacity] per frame -- fixed scatter so
// the "handmade sticker" doodles never reshuffle on re-render. Ported
// directly from the original design rather than approximated.
const SCATTER: Array<[[number, number, number, number, number], [number, number, number, number, number]]> = [
  [[8, 74, 14, 19, 0.95], [66, 6, -12, 13, 0.7]],
  [[58, 80, -18, 16, 0.9], [12, 12, 9, 12, 0.65]],
  [[70, 22, 12, 18, 0.92], [16, 86, -14, 13, 0.6]],
  [[14, 30, -10, 15, 0.88], [62, 88, 16, 14, 0.68]],
]

interface FilmFrameProps {
  label: string
  window?: string
  myPhotoUrl: string | null
  partnerPhotoUrl: string | null
  hasMyPhoto: boolean
  hasPartnerPhoto: boolean
  /** Whether the viewer's own photo renders on the left. Seat A is always on
   * the left and seat B always on the right, on every screen, regardless of
   * who's currently logged in -- so this should be `viewer's own seat === 'A'`,
   * not just `true`. A fixed strip shouldn't rearrange itself depending on
   * who's looking at it. */
  mineOnLeft: boolean
  isLive?: boolean
  isMissed?: boolean
  look: ValidLook
  paper: ValidPaper
  stickerSet: ValidStickerSet
  stickerIndex?: number
  onClick?: () => void
}

export function FilmFrame({
  label,
  window,
  myPhotoUrl,
  partnerPhotoUrl,
  hasMyPhoto,
  hasPartnerPhoto,
  mineOnLeft,
  isLive,
  isMissed,
  look,
  paper,
  stickerSet,
  stickerIndex = 0,
  onClick,
}: FilmFrameProps) {
  const L = LOOKS_METADATA[look] ?? LOOKS_METADATA.Sepia
  const P = PAPERS_METADATA[paper] ?? PAPERS_METADATA.Blush
  const glyphs = STICKERS_METADATA[stickerSet] ?? STICKERS_METADATA.Love
  const i = stickerIndex % 4
  const d1 = glyphs[i % glyphs.length]
  const d2 = glyphs[(i + 2) % glyphs.length]
  const seamGlyph = glyphs[(i + 1) % glyphs.length]
  const scatter = SCATTER[i]

  const doodleStyle = (spec: [number, number, number, number, number]): React.CSSProperties => ({
    position: 'absolute',
    top: `${spec[0]}%`,
    left: `${spec[1]}%`,
    transform: `translate(-50%,-50%) rotate(${spec[2]}deg)`,
    fontSize: spec[3] + 4,
    lineHeight: 1,
    color: P.paper,
    opacity: spec[4],
    pointerEvents: 'none',
    zIndex: 4,
    textShadow: `0 0 2px ${P.accent}, 0 0 6px rgba(0,0,0,.5), 0 2px 5px rgba(0,0,0,.4)`,
  })

  const Half = ({ photo, has, placeholder }: { photo: string | null; has: boolean; placeholder: string }) => (
    <div style={{ flex: 1, minWidth: 0, position: 'relative', overflow: 'hidden', filter: L.filter }}>
      {has && photo ? (
        <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            background: P.backdrop,
            color: 'rgba(255,255,255,.6)',
            font: "600 8.5px Archivo",
            letterSpacing: '.16em',
            textTransform: 'uppercase',
            textAlign: 'center',
            padding: 8,
            textShadow: '0 1px 3px rgba(0,0,0,.4)',
          }}
        >
          {placeholder}
        </div>
      )}
    </div>
  )

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      style={{
        display: 'flex',
        minWidth: 0,
        height: 112,
        position: 'relative',
        background: P.backdrop,
        overflow: 'hidden',
        border: isLive ? '2px solid #E8B65A' : 0,
        boxShadow: isLive ? '0 0 16px rgba(232,182,90,.55) inset' : 'none',
        padding: 0,
        cursor: onClick ? 'pointer' : 'default',
        width: '100%',
        textAlign: 'left',
      }}
    >
      {mineOnLeft ? (
        <>
          <Half photo={myPhotoUrl} has={hasMyPhoto} placeholder={isMissed ? 'missed' : isLive ? 'your seat' : '—'} />
          <Half photo={partnerPhotoUrl} has={hasPartnerPhoto} placeholder="waiting" />
        </>
      ) : (
        <>
          <Half photo={partnerPhotoUrl} has={hasPartnerPhoto} placeholder="waiting" />
          <Half photo={myPhotoUrl} has={hasMyPhoto} placeholder={isMissed ? 'missed' : isLive ? 'your seat' : '—'} />
        </>
      )}

      {/* Seam: dark blend suggesting where the two halves are joined, a
          scattered pair of sticker doodles, and a rotated glyph badge
          straddling the seam -- this is the "handmade strip" texture that
          a flat divider line doesn't give you. */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: '50%',
          width: 22,
          transform: 'translateX(-50%)',
          background: 'linear-gradient(90deg,transparent,rgba(0,0,0,.22) 42%,rgba(0,0,0,.22) 58%,transparent)',
          pointerEvents: 'none',
          zIndex: 3,
        }}
      />
      <div style={doodleStyle(scatter[0])}>{d1}</div>
      <div style={doodleStyle(scatter[1])}>{d2}</div>
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: 30,
          height: 30,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          transform: `translate(-50%,-50%) rotate(${(i % 2 ? 1 : -1) * 8}deg)`,
          fontSize: 15,
          lineHeight: 1,
          background: P.paper,
          color: P.accent,
          zIndex: 5,
          boxShadow: '0 2px 8px rgba(0,0,0,.4)',
        }}
      >
        {seamGlyph}
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '4px 6px',
          background: 'linear-gradient(0deg,rgba(18,8,7,.85),transparent)',
          font: "600 7.5px Archivo",
          letterSpacing: '.18em',
          textTransform: 'uppercase',
          color: 'rgba(240,227,200,.85)',
          pointerEvents: 'none',
          zIndex: 6,
        }}
      >
        {label}
        {window ? ` · ${window}` : ''}
      </div>
    </button>
  )
}
