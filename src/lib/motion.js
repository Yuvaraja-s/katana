// Environment flags and small math helpers shared across the film.

const media = (query) =>
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null

const reducedMotionQuery = media('(prefers-reduced-motion: reduce)')

export const prefersReducedMotion = () => Boolean(reducedMotionQuery?.matches)

export const isSmallScreen = () => Boolean(media('(max-width: 767px)')?.matches)

export const prefersSaveData = () =>
  Boolean(typeof navigator !== 'undefined' && navigator.connection?.saveData)

export const isAnnotateMode = () =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('annotate')

let webglSupport
/** True when the browser can create a WebGL context. Probed once, then the context is released. */
export function hasWebGL() {
  if (webglSupport !== undefined) return webglSupport
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    webglSupport = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webglSupport = false
  }
  return webglSupport
}

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))

export const lerp = (a, b, t) => a + (b - a) * t

/** Where `value` sits inside [start, end], clamped to 0..1. */
export const progressIn = (value, start, end) => clamp((value - start) / (end - start))

export const smoothstep = (t) => t * t * (3 - 2 * t)
