import { LOOKS_METADATA, PAPERS_METADATA, STICKERS_METADATA, type ValidLook, type ValidPaper, type ValidStickerSet } from '../constants/theme'

interface FilmFrameProps {
  label: string
  window?: string
  myPhotoUrl: string | null
  partnerPhotoUrl: string | null
  hasMyPhoto: boolean
  hasPartnerPhoto: boolean
  isLive?: boolean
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
  isLive,
  look,
  paper,
  stickerSet,
  stickerIndex = 0,
  onClick,
}: FilmFrameProps) {
  const L = LOOKS_METADATA[look] ?? LOOKS_METADATA.Sepia
  const P = PAPERS_METADATA[paper] ?? PAPERS_METADATA.Blush
  const glyphs = STICKERS_METADATA[stickerSet] ?? STICKERS_METADATA.Love
  const glyph = glyphs[stickerIndex % glyphs.length]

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
        height: 170,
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
      <Half photo={myPhotoUrl} has={hasMyPhoto} placeholder={isLive ? 'your seat' : '—'} />
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: 28,
          height: 28,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          transform: 'translate(-50%,-50%)',
          fontSize: 14,
          background: P.paper,
          color: P.accent,
          zIndex: 5,
          boxShadow: '0 2px 8px rgba(0,0,0,.4)',
        }}
      >
        {glyph}
      </div>
      <Half photo={partnerPhotoUrl} has={hasPartnerPhoto} placeholder="waiting" />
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
        }}
      >
        {label}
        {window ? ` · ${window}` : ''}
      </div>
    </button>
  )
}
