// Blocking for the two drawn stand-in scenes, in 1920×1080 frame pixels.
//
// The stand-ins play whenever a shot's video is missing or cannot load. Their
// motion is linear wherever an annotation tracks it, so the callouts in
// src/data/film.js can follow the figures exactly. Once real footage is in
// public/videos, re-pick annotation points with ?annotate.

export const FRAME = { width: 1920, height: 1080 }

export const WANDERER = {
  origin: [960, 700], // camera push-in centre
  zoom: [1, 1.2],
  skyZoom: [1, 1.05],
  figure: [1010, 850], // feet
  moon: { cx: 1010, cy: 470, r: 230, rise: [40, -40] },
}

/** A point drawn in the wanderer scene, at video time t, in normalised frame coordinates. */
export function wandererPoint(x, y, t) {
  const [ox, oy] = WANDERER.origin
  const s = WANDERER.zoom[0] + (WANDERER.zoom[1] - WANDERER.zoom[0]) * t
  return [(ox + (x - ox) * s) / FRAME.width, (oy + (y - oy) * s) / FRAME.height]
}

/** The moon's left limb, which rises and sits on a slower parallax layer. */
export function moonLimb(t) {
  const [ox, oy] = WANDERER.origin
  const { cx, cy, r, rise } = WANDERER.moon
  const s = WANDERER.skyZoom[0] + (WANDERER.skyZoom[1] - WANDERER.skyZoom[0]) * t
  const y = cy + rise[0] + (rise[1] - rise[0]) * t
  return [(ox + (cx - r - ox) * s) / FRAME.width, (oy + (y - oy) * s) / FRAME.height]
}

export const DUEL = {
  feetY: 860,
  approachEnd: 0.58,
  left: [560, 880],
  right: [1360, 1040],
  raise: [0.36, 0.44],
  // Matches the footage, where the blades first meet at 0.62.
  cross: [0.62, 0.66],
  after: { left: 1230, right: 690 },
  fall: [0.82, 0.94],
}

const approach = (t) => Math.min(t / DUEL.approachEnd, 1)
export const duelLeftX = (t) => DUEL.left[0] + (DUEL.left[1] - DUEL.left[0]) * approach(t)
export const duelRightX = (t) => DUEL.right[0] + (DUEL.right[1] - DUEL.right[0]) * approach(t)

export const nx = (x) => x / FRAME.width
export const ny = (y) => y / FRAME.height
