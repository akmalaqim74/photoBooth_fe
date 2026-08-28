import { useEffect, useRef, useState } from 'react'

// Classic 35mm "landscape" film ratio -- fits the theme, and close to how
// the frame slots actually render. Phones default to wildly different
// native camera aspect ratios (portrait, square, 16:9...), so every capture
// is center-cropped to this same ratio before upload -- otherwise whichever
// phone has a narrower/taller native stream ends up looking "zoomed in"
// once CSS object-fit:cover has to crop far more of it to fill the slot.
const TARGET_ASPECT_RATIO = 3 / 2

interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>
  ready: boolean
  error: string | null
  capture: () => Promise<Blob | null>
  retry: () => void
}

export function useCamera(facingMode: 'user' | 'environment' = 'user'): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setReady(false)
    setError(null)

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode, aspectRatio: { ideal: TARGET_ASPECT_RATIO } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) videoRef.current.srcObject = stream
        setReady(true)
      })
      .catch(() => {
        if (!cancelled) setError('Could not access the camera. Check your browser permissions, then try again.')
      })

    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [facingMode, attempt])

  const retry = () => setAttempt((n) => n + 1)

  const capture = async (): Promise<Blob | null> => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return null

    const { videoWidth, videoHeight } = video
    const sourceRatio = videoWidth / videoHeight

    // Center-crop to TARGET_ASPECT_RATIO regardless of the device's native
    // stream shape, so every captured photo has the same proportions.
    let sx = 0
    let sy = 0
    let sWidth = videoWidth
    let sHeight = videoHeight
    if (sourceRatio > TARGET_ASPECT_RATIO) {
      sWidth = videoHeight * TARGET_ASPECT_RATIO
      sx = (videoWidth - sWidth) / 2
    } else {
      sHeight = videoWidth / TARGET_ASPECT_RATIO
      sy = (videoHeight - sHeight) / 2
    }

    const canvas = document.createElement('canvas')
    canvas.width = sWidth
    canvas.height = sHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // The live preview is shown mirrored (scaleX(-1) in Capture.tsx) --
    // that's the natural "look in a mirror" framing people expect from a
    // front camera. Mirror the capture the same way, or whichever side you
    // frame yourself on in the preview ends up on the opposite side in the
    // saved photo.
    ctx.translate(sWidth, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight)

    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9))
  }

  return { videoRef, ready, error, capture, retry }
}
