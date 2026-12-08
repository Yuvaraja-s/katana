import { progressIn } from './motion'

/** Fade in over 0.05 from `start`, fade out over the last 0.04 before `end`. */
export function revealAt(t, [start, end]) {
  return Math.min(progressIn(t, start, start + 0.05), 1 - progressIn(t, end - 0.04, end))
}

/** A track is a function t → [x, y] or keyframes [[t, x, y], ...], linearly interpolated. */
export function sampleTrack(track, t) {
  if (typeof track === 'function') return track(t)
  const first = track[0]
  if (track.length === 1 || t <= first[0]) return [first[1], first[2]]
  for (let i = 1; i < track.length; i++) {
    const [t1, x1, y1] = track[i]
    if (t <= t1) {
      const [t0, x0, y0] = track[i - 1]
      const k = (t - t0) / (t1 - t0 || 1)
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]
    }
  }
  const last = track[track.length - 1]
  return [last[1], last[2]]
}

const FPS = 24
const pad = (n) => String(n).padStart(2, '0')

/** Seconds to SMPTE-style HH:MM:SS:FF at 24 fps. */
export function timecode(seconds) {
  const frames = Math.max(0, Math.floor(seconds * FPS))
  const ff = frames % FPS
  const s = Math.floor(frames / FPS) % 60
  const m = Math.floor(frames / (FPS * 60)) % 60
  const h = Math.floor(frames / (FPS * 3600))
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(ff)}`
}
