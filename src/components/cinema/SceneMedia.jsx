import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getVideo, markVideoFailed, requestVideo, subscribeVideo } from '../../lib/media'

const SEEK_EPSILON = 0.02 // under half a frame at 24 fps
const BUFFERING_AFTER = 280 // ms a seek may take before the transport says so
const LETTERBOX_FADE = 'linear-gradient(transparent, #000 16%, #000 84%, transparent)'
/** Places a layer on the cover rectangle that SceneMedia publishes. */
const COVER = {
  left: 'var(--cover-x)',
  top: 'var(--cover-y)',
  width: 'var(--cover-w)',
  height: 'var(--cover-h)',
  maskImage: 'var(--cover-fade)',
}

function useVideoEntry(id) {
  return useSyncExternalStore(
    (onChange) => subscribeVideo(id, onChange),
    () => getVideo(id),
  )
}

/** Muted autoplay is allowed, and one play/pause makes iOS paint frames on seek. */
function primeForSeeking(video) {
  const attempt = video.play?.()
  if (attempt?.then) attempt.then(() => video.pause()).catch(() => {})
}

/**
 * The shot itself. Plays the scene's video with currentTime driven by scroll,
 * or the drawn stand-in while the video loads, or when it cannot.
 */
export default function SceneMedia({ ctrl, Fallback }) {
  const { scene } = ctrl
  const media = useVideoEntry(scene.id)
  const box = useRef(null)
  const videoRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [broken, setBroken] = useState(false)
  const [fallbackGone, setFallbackGone] = useState(false)

  useEffect(() => {
    requestVideo(scene.id, scene.sources)
  }, [scene])

  // Track the stage size and expose the cover rectangle as CSS variables, so the
  // stand-in scene and the video crop exactly the same way.
  useEffect(() => {
    const el = box.current
    const measure = () => {
      const W = el.clientWidth
      const H = el.clientHeight
      ctrl.setViewport(W, H, W < 768 ? (scene.mobileFocus ?? scene.focus) : scene.focus, scene.minSpan)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()

    let last = ''
    const off = ctrl.subscribe(({ rect, H }) => {
      const key = `${rect.x}|${rect.y}|${rect.w}|${rect.h}`
      if (key === last) return
      last = key
      el.style.setProperty('--cover-x', `${rect.x}px`)
      el.style.setProperty('--cover-y', `${rect.y}px`)
      el.style.setProperty('--cover-w', `${rect.w}px`)
      el.style.setProperty('--cover-h', `${rect.h}px`)
      // A letterboxed frame fades into the black above and below it.
      el.style.setProperty('--cover-fade', rect.h < H - 1 ? LETTERBOX_FADE : 'none')
    })
    return () => {
      ro.disconnect()
      off()
    }
  }, [ctrl, scene])

  // Scrub: while the shot is on screen, a rAF loop seeks toward the scroll
  // position. It never issues a seek while one is in flight, which keeps fast
  // scrolling from queueing up seeks the decoder cannot keep up with.
  useEffect(() => {
    const video = videoRef.current
    if (!ready || !video) return
    let raf = 0
    let seekStarted = 0

    const frame = () => {
      raf = requestAnimationFrame(frame)
      const duration = video.duration
      if (!Number.isFinite(duration) || duration <= 0) return
      if (video.seeking) {
        if (seekStarted && performance.now() - seekStarted > BUFFERING_AFTER) ctrl.setBuffering(true)
        return
      }
      ctrl.setBuffering(false)
      const target = ctrl.t * Math.max(0, duration - 0.05)
      if (Math.abs(video.currentTime - target) < SEEK_EPSILON) return
      seekStarted = performance.now()
      video.currentTime = target
    }

    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      raf = entry.isIntersecting ? requestAnimationFrame(frame) : 0
    })
    io.observe(box.current)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      ctrl.setBuffering(false)
    }
  }, [ready, ctrl])

  // Let the video's fade-in finish before removing the stand-in under it.
  useEffect(() => {
    if (!ready) return
    const id = setTimeout(() => setFallbackGone(true), 900)
    return () => clearTimeout(id)
  }, [ready])

  const showVideo = media.status === 'ready' && !broken
  const showFallback = !showVideo || !fallbackGone

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden bg-black">
      {showFallback && (
        <div className="absolute" style={COVER}>
          <Fallback ctrl={ctrl} />
        </div>
      )}

      {showVideo && (
        <video
          ref={(el) => {
            videoRef.current = el
            if (el) {
              el.muted = true
              el.setAttribute('muted', '')
            }
          }}
          src={media.url}
          poster={scene.poster ?? undefined}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          aria-hidden="true"
          className={`absolute max-w-none object-cover transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
          style={COVER}
          onLoadedMetadata={(event) => {
            const el = event.currentTarget
            ctrl.setFrame(el.videoWidth, el.videoHeight)
            ctrl.setDuration(el.duration)
          }}
          onLoadedData={(event) => {
            primeForSeeking(event.currentTarget)
            setReady(true)
            ctrl.setSource('video')
          }}
          onError={() => {
            setBroken(true)
            setReady(false)
            ctrl.setSource('drawn')
            markVideoFailed(scene.id, 'The browser could not decode this video.')
          }}
        />
      )}
    </div>
  )
}
