import { LOOKS_METADATA, PAPERS_METADATA, STICKERS_METADATA, type ValidLook, type ValidPaper, type ValidStickerSet } from '../constants/theme'
import type { DispensedStrip } from '../types/domain'

// [top%, left%, rotationDeg, sizePx, opacity] per frame -- same fixed
// scatter table as FilmFrame.tsx, so the downloaded/shared image looks like
// the same physical object as the on-screen strip, not a simplified export.
const SCATTER: Array<[[number, number, number, number, number], [number, number, number, number, number]]> = [
  [[8, 74, 14, 19, 0.95], [66, 6, -12, 13, 0.7]],
  [[58, 80, -18, 16, 0.9], [12, 12, 9, 12, 0.65]],
  [[70, 22, 12, 18, 0.92], [16, 86, -14, 13, 0.6]],
  [[14, 30, -10, 15, 0.88], [62, 88, 16, 14, 0.68]],
]

const CANVAS_WIDTH = 1080
const CARD_PADDING = 36
const SPROCKET_WIDTH = 22
const SPROCKET_GAP = 22
const SEAM_WIDTH = 12
const MOTIF_ROW_HEIGHT = 44
const GAP_BETWEEN_FRAMES = 18
const FOOTER_HEIGHT = 84

const frameAreaWidth = CANVAS_WIDTH - CARD_PADDING * 2 - SPROCKET_WIDTH * 2 - SPROCKET_GAP * 2
const halfWidth = (frameAreaWidth - SEAM_WIDTH) / 2
const frameWidth = frameAreaWidth
const frameHeight = Math.round(halfWidth / 1.5) // matches the 3:2 capture ratio

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load a photo for the strip'))
    img.src = src
  })

const loadFonts = async (): Promise<void> => {
  try {
    await Promise.all([
      document.fonts.load("700 40px 'Bodoni Moda'"),
      document.fonts.load("600 20px 'Archivo'"),
    ])
  } catch {
    // Fall back to system fonts silently if the webfont isn't ready in time.
  }
}

const drawCover = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dWidth: number,
  dHeight: number,
): void => {
  const sourceRatio = img.width / img.height
  const targetRatio = dWidth / dHeight
  let sx = 0
  let sy = 0
  let sWidth = img.width
  let sHeight = img.height

  if (sourceRatio > targetRatio) {
    sWidth = img.height * targetRatio
    sx = (img.width - sWidth) / 2
  } else {
    sHeight = img.width / targetRatio
    sy = (img.height - sHeight) / 2
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)
}

const drawMotifRow = (ctx: CanvasRenderingContext2D, motif: string, color: string, y: number, height: number): void => {
  ctx.save()
  ctx.fillStyle = color
  ctx.globalAlpha = 0.75
  ctx.font = '16px Archivo, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = '10px'
  // Repeat the motif to comfortably fill the width without measuring exactly.
  const text = motif.repeat(3)
  ctx.fillText(text, CANVAS_WIDTH / 2, y + height / 2, frameAreaWidth + SPROCKET_WIDTH * 2 + SPROCKET_GAP * 2)
  ctx.restore()
}

// Ported from FilmTray's sprocketStyle (a repeating radial-gradient dot
// pattern down each side of the tray) -- without this the strip just reads
// as a plain card, not a physical film print.
const drawSprocketColumn = (ctx: CanvasRenderingContext2D, x: number, yTop: number, yBottom: number, ink: string): void => {
  ctx.save()
  ctx.fillStyle = ink
  ctx.globalAlpha = 0.45
  const spacing = 35
  const radius = 6.5
  for (let y = yTop + spacing / 2; y < yBottom; y += spacing) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

const drawDoodle = (
  ctx: CanvasRenderingContext2D,
  frameX: number,
  frameY: number,
  spec: [number, number, number, number, number],
  glyph: string,
  paperColor: string,
  accentColor: string,
): void => {
  const [topPct, leftPct, rotationDeg, sizePx, opacity] = spec
  const x = frameX + (leftPct / 100) * frameWidth
  const y = frameY + (topPct / 100) * frameHeight

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((rotationDeg * Math.PI) / 180)
  ctx.globalAlpha = opacity
  ctx.shadowColor = accentColor
  ctx.shadowBlur = 6
  ctx.fillStyle = paperColor
  ctx.font = `${sizePx + 4}px Archivo, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(glyph, 0, 0)
  ctx.restore()
}

export interface StripFrameImages {
  myImg: HTMLImageElement | null
  partnerImg: HTMLImageElement | null
}

/**
 * Renders the full dispensed strip (all 4 frames, both people's photos) as a
 * single composited image -- used for both "download" and "share", so
 * neither of those actions leaves the user with a pile of raw separate
 * photos instead of the one keepsake strip they'd actually expect. Carries
 * the same sprocket holes / seam blend / scattered stickers as the
 * on-screen FilmFrame + FilmTray, since this is literally what gets shared
 * outside the app -- it should look like the same physical object.
 *
 * `viewerIsSeatA` keeps "my side" on the left, matching what the viewer sees
 * on the Strip screen itself -- the export should look like what they were
 * just looking at, not a different arrangement.
 */
export const renderStripImage = async (strip: DispensedStrip, viewerIsSeatA: boolean): Promise<Blob> => {
  await loadFonts()

  const look = LOOKS_METADATA[strip.look as ValidLook] ?? LOOKS_METADATA.Sepia
  const paper = PAPERS_METADATA[strip.paper as ValidPaper] ?? PAPERS_METADATA.Blush
  const stickers = STICKERS_METADATA[strip.sticker_set as ValidStickerSet] ?? STICKERS_METADATA.Love

  const frameImages: StripFrameImages[] = await Promise.all(
    strip.frames.map(async (frame) => {
      const myUrl = viewerIsSeatA ? frame.user_a_photo_url : frame.user_b_photo_url
      const partnerUrl = viewerIsSeatA ? frame.user_b_photo_url : frame.user_a_photo_url
      const [myImg, partnerImg] = await Promise.all([
        myUrl ? loadImage(myUrl).catch(() => null) : Promise.resolve(null),
        partnerUrl ? loadImage(partnerUrl).catch(() => null) : Promise.resolve(null),
      ])
      return { myImg, partnerImg }
    }),
  )

  const canvasHeight =
    CARD_PADDING * 2 + MOTIF_ROW_HEIGHT * 2 + frameHeight * strip.frames.length + GAP_BETWEEN_FRAMES * (strip.frames.length - 1) + FOOTER_HEIGHT

  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_WIDTH
  canvas.height = canvasHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not prepare the strip image')

  // Paper background
  ctx.fillStyle = paper.paper
  ctx.fillRect(0, 0, CANVAS_WIDTH, canvasHeight)

  let y = CARD_PADDING
  drawMotifRow(ctx, paper.motif, paper.accent, y, MOTIF_ROW_HEIGHT)
  y += MOTIF_ROW_HEIGHT

  const frameAreaX = CARD_PADDING + SPROCKET_WIDTH + SPROCKET_GAP
  const sprocketLeftX = CARD_PADDING + SPROCKET_WIDTH / 2
  const sprocketRightX = CANVAS_WIDTH - CARD_PADDING - SPROCKET_WIDTH / 2

  const framesTop = y
  strip.frames.forEach((frame, i) => {
    const { myImg, partnerImg } = frameImages[i]
    const x = frameAreaX

    ctx.save()
    ctx.filter = look.filter
    if (myImg) drawCover(ctx, myImg, x, y, halfWidth, frameHeight)
    else {
      ctx.fillStyle = 'rgba(0,0,0,.25)'
      ctx.fillRect(x, y, halfWidth, frameHeight)
    }
    if (partnerImg) drawCover(ctx, partnerImg, x + halfWidth + SEAM_WIDTH, y, halfWidth, frameHeight)
    else {
      ctx.fillStyle = 'rgba(0,0,0,.25)'
      ctx.fillRect(x + halfWidth + SEAM_WIDTH, y, halfWidth, frameHeight)
    }
    ctx.restore()

    // Seam: soft dark blend where the two halves meet, like a fold/cut.
    ctx.save()
    const seamGradient = ctx.createLinearGradient(x + frameWidth / 2 - 30, 0, x + frameWidth / 2 + 30, 0)
    seamGradient.addColorStop(0, 'rgba(0,0,0,0)')
    seamGradient.addColorStop(0.42, 'rgba(0,0,0,.22)')
    seamGradient.addColorStop(0.58, 'rgba(0,0,0,.22)')
    seamGradient.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = seamGradient
    ctx.fillRect(x + frameWidth / 2 - 30, y, 60, frameHeight)
    ctx.restore()

    // Two scattered sticker doodles, positioned relative to the whole frame.
    const [d1Spec, d2Spec] = SCATTER[i % SCATTER.length]
    const d1 = stickers[i % stickers.length]
    const d2 = stickers[(i + 2) % stickers.length]
    drawDoodle(ctx, x, y, d1Spec, d1, paper.paper, paper.accent)
    drawDoodle(ctx, x, y, d2Spec, d2, paper.paper, paper.accent)

    // Seam badge with a sticker glyph, alternating tilt per frame.
    const seamGlyph = stickers[(i + 1) % stickers.length]
    const badgeR = 26
    const cx = x + frameWidth / 2
    const cy = y + frameHeight / 2
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(((i % 2 ? 1 : -1) * 8 * Math.PI) / 180)
    ctx.beginPath()
    ctx.arc(0, 0, badgeR, 0, Math.PI * 2)
    ctx.fillStyle = paper.paper
    ctx.shadowColor = 'rgba(0,0,0,.4)'
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = paper.accent
    ctx.font = '26px Archivo, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(seamGlyph, 0, 1)
    ctx.restore()

    // Slot label tag
    ctx.save()
    const tagGradient = ctx.createLinearGradient(0, y + frameHeight - 40, 0, y + frameHeight)
    tagGradient.addColorStop(0, 'rgba(18,8,7,0)')
    tagGradient.addColorStop(1, 'rgba(18,8,7,.75)')
    ctx.fillStyle = tagGradient
    ctx.fillRect(x, y + frameHeight - 40, frameWidth, 40)
    ctx.fillStyle = 'rgba(240,227,200,.9)'
    ctx.font = '600 15px Archivo, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(frame.label.toUpperCase(), x + 12, y + frameHeight - 14)
    ctx.restore()

    y += frameHeight + (i < strip.frames.length - 1 ? GAP_BETWEEN_FRAMES : 0)
  })

  drawSprocketColumn(ctx, sprocketLeftX, framesTop, y, paper.ink)
  drawSprocketColumn(ctx, sprocketRightX, framesTop, y, paper.ink)

  drawMotifRow(ctx, paper.motif, paper.accent, y, MOTIF_ROW_HEIGHT)
  y += MOTIF_ROW_HEIGHT

  // Footer: couple name + roll number
  ctx.save()
  ctx.fillStyle = paper.ink
  ctx.font = "700 34px 'Bodoni Moda', serif"
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(`${strip.couple_name} ♥`, CARD_PADDING, y + FOOTER_HEIGHT / 2)

  ctx.font = '600 16px Archivo, sans-serif'
  ctx.textAlign = 'right'
  ctx.globalAlpha = 0.6
  ctx.fillText(`ROLL ${strip.roll_number}`, CANVAS_WIDTH - CARD_PADDING, y + FOOTER_HEIGHT / 2)
  ctx.restore()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not export the strip image'))),
      'image/png',
      0.95,
    )
  })
}
