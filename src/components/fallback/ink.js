// Seeded shapes for the drawn stand-in scenes: ink-wash ridgelines and grass.

export function mulberry32(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A soft mountain ridge, closed to the bottom of the frame. */
export function ridgePath({ seed, base, amp, step = 70, from = -320, to = 2240, bottom = 1100 }) {
  const rand = mulberry32(seed)
  const pts = []
  let y = base
  for (let x = from; x <= to; x += step) {
    const peak = rand() > 0.82 ? amp * (0.6 + rand() * 0.6) : 0
    const target = base - rand() * amp * 0.55 - peak
    y += (target - y) * 0.55
    pts.push([x, y])
  }
  let d = `M${from} ${bottom} L${pts[0][0]} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    d += ` Q${x0} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`
  }
  const last = pts[pts.length - 1]
  return `${d} L${last[0]} ${last[1].toFixed(1)} L${to} ${bottom} Z`
}

/** Many thin curved blades of grass as one filled path. */
export function grassPath({ seed, count, baseY, height, from = -40, to = 1960, lean = 18 }) {
  const rand = mulberry32(seed)
  let d = ''
  for (let i = 0; i < count; i++) {
    const x = from + rand() * (to - from)
    const h = height * (0.35 + rand() * 0.65)
    const w = 1.6 + rand() * 2.2
    const l = (rand() - 0.35) * lean * 2
    const y = baseY + rand() * 30
    d +=
      `M${(x - w).toFixed(1)} ${y.toFixed(1)}` +
      ` Q${(x + l * 0.3).toFixed(1)} ${(y - h * 0.55).toFixed(1)} ${(x + l).toFixed(1)} ${(y - h).toFixed(1)}` +
      ` Q${(x + l * 0.3 + w * 0.6).toFixed(1)} ${(y - h * 0.5).toFixed(1)} ${(x + w).toFixed(1)} ${y.toFixed(1)}Z`
  }
  return d
}

/** Short horizontal strokes, for light breaking on water. */
export function shimmerPath({ seed, count, cx, top, rows, spacing, spread }) {
  const rand = mulberry32(seed)
  let d = ''
  for (let i = 0; i < count; i++) {
    const row = Math.floor(rand() * rows)
    const y = top + row * spacing
    const width = 20 + rand() * 120 * (1 - row / rows / 1.5)
    const x = cx + (rand() - 0.5) * spread * (0.5 + row / rows)
    d += `M${(x - width / 2).toFixed(1)} ${y}h${width.toFixed(1)}`
  }
  return d
}
