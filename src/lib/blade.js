// The katana's side profile, in drawing units (one unit ≈ 0.56 mm).
// Edge down, point to the right. The 3D model and the SVG blueprint are both
// built from these curves, so their callouts point at the same steel.

const SPINE = [
  [650, 226],
  [1050, 240],
  [1550, 232],
  [1890, 192],
]
const EDGE = [
  [650, 262],
  [1050, 277],
  [1550, 268],
  [1862, 226],
]
const TIP = [1915, 196]
const SPINE_TIP_CTRL = [1906, 191]
const EDGE_TIP_CTRL = [1900, 222]

/** Fraction of the blade's length where the yokote line starts the point. */
export const YOKOTE = 0.94

/** Centre of the whole sword, used to centre the 3D model. */
export const CENTER = [1012, 244]

export const PARTS_X = {
  kashira: [112, 130],
  tsuka: [130, 556],
  fuchi: [556, 566],
  seppaBack: [566, 570],
  tsuba: [570, 578],
  seppaFront: [578, 582],
  habaki: [582, 652],
}

const cubic = ([p0, p1, p2, p3], t) => {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]
}

const quad = (p0, p1, p2, t) => {
  const u = 1 - t
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]
}

/** Point on the back of the blade (mune) at s ∈ [0, 1] from habaki to tip. */
export function spineAt(s) {
  if (s <= YOKOTE) return cubic(SPINE, s / YOKOTE)
  return quad(SPINE[3], SPINE_TIP_CTRL, TIP, (s - YOKOTE) / (1 - YOKOTE))
}

/** Point on the cutting edge (ha) at s. */
export function edgeAt(s) {
  if (s <= YOKOTE) return cubic(EDGE, s / YOKOTE)
  return quad(EDGE[3], EDGE_TIP_CTRL, TIP, (s - YOKOTE) / (1 - YOKOTE))
}

/** A point across the blade: frac 0 is the spine, 1 the edge. */
export function bladePoint(s, frac) {
  const a = spineAt(s)
  const b = edgeAt(s)
  return [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac]
}

/** Where the ridge line (shinogi) runs, as a fraction from the spine. */
export const SHINOGI = 0.3

/**
 * The temper line (hamon): a slow wave with smaller irregular steps, the
 * notare-midare pattern. Starts close to the edge at the collar and follows the
 * curve of the point as the boshi.
 */
export function hamonAt(s) {
  if (s > YOKOTE) return 0.66 + 0.04 * Math.cos(((s - YOKOTE) / (1 - YOKOTE)) * Math.PI)
  const wave = 0.055 * Math.sin(s * 46) + 0.025 * Math.sin(s * 113 + 1.7) + 0.012 * Math.sin(s * 271 + 0.4)
  const settle = s < 0.05 ? (0.05 - s) * 2.2 : 0
  return Math.min(0.9, 0.7 + wave + settle)
}

/**
 * Half thickness (drawing units) across the blade at s and frac. Thickest on
 * the ridge line, thinning toward both spine and edge, and toward the point.
 */
export function halfThickness(s, frac) {
  const taper = 1 - 0.32 * s
  const tip = s > YOKOTE ? 1 - (s - YOKOTE) / (1 - YOKOTE) : 1
  let k
  if (frac <= SHINOGI) k = 0.68 + 0.32 * (frac / SHINOGI)
  else k = 1 - ((frac - SHINOGI) / (1 - SHINOGI)) * 0.93
  return 3.7 * taper * k * Math.max(tip, 0.04)
}

/** Closed outline of the blade as an SVG path. */
export function bladeOutlinePath(samples = 120) {
  const top = []
  const bottom = []
  for (let i = 0; i <= samples; i++) {
    const s = i / samples
    top.push(spineAt(s))
    bottom.push(edgeAt(s))
  }
  const fmt = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`
  return `M${top.map(fmt).join(' L')} L${bottom.reverse().map(fmt).join(' L')} Z`
}

/** An open path at a fixed or varying fraction across the blade. */
export function bladeLinePath(fracAt, { from = 0, to = 1, samples = 160 } = {}) {
  const pts = []
  for (let i = 0; i <= samples; i++) {
    const s = from + ((to - from) * i) / samples
    pts.push(bladePoint(s, typeof fracAt === 'function' ? fracAt(s) : fracAt))
  }
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`
}
