import { memo, useImperativeHandle, useRef } from 'react'
import { clamp, progressIn } from '../../lib/motion'

const EDGE = 16 // px kept clear at the sides
const EDGE_RIGHT = 88 // clear of the act title that runs down the right side
const EDGE_RIGHT_COMPACT = 48
const TOP_CLEAR = 88 // below the navigation
const BOTTOM_CLEAR = 100 // above the transport

/**
 * Hairline callouts: an anchor point, a thin elbow line, and a two-line label.
 * It knows nothing about video or 3D; callers project their own anchors and
 * pass screen positions to update(), which writes the DOM directly.
 *
 * entry: { id, r, a: [x, y], b?: [x, y], value? }  r is the reveal, 0..1
 */
function AnnotationLayer({ items, ref, className = '' }) {
  const root = useRef(null)
  const nodes = useRef(null)

  useImperativeHandle(
    ref,
    () => ({
      update(entries, width, height) {
        if (!root.current) return
        nodes.current ??= collect(root.current, items)
        const compact = width < 768
        for (const entry of entries) {
          const node = nodes.current.get(entry.id)
          if (node) render(node, entry, width, height, compact)
        }
      },
    }),
    [items],
  )

  return (
    <div ref={root} className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
      <svg className="anno-svg absolute inset-0 size-full overflow-visible">
        {items.map((item) => (
          <g key={item.id} data-anno={item.id} style={{ visibility: 'hidden' }}>
            {item.type === 'span' ? (
              <>
                <line data-el="line" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
                <line data-el="tick-a" />
                <line data-el="tick-b" />
                <polyline data-el="stem" />
              </>
            ) : (
              <>
                <polyline data-el="line" pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
                <circle data-el="ring" className="anno-ring" r="6" />
                <circle data-el="dot" className="anno-dot" r="0" />
              </>
            )}
          </g>
        ))}
      </svg>

      {items.map((item) => (
        <div key={item.id} data-anno-label={item.id} className="anno-label" style={{ visibility: 'hidden' }}>
          <span className="label block">{item.label}</span>
          <span className="anno-detail">
            <span className="anno-detail__kanji" lang="ja">
              {item.kanji}
            </span>
            <span data-el="value">{item.detail}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

export default memo(AnnotationLayer)

function collect(root, items) {
  const map = new Map()
  for (const item of items) {
    const g = root.querySelector(`[data-anno="${item.id}"]`)
    const label = root.querySelector(`[data-anno-label="${item.id}"]`)
    if (!g || !label) continue
    const el = (name) => g.querySelector(`[data-el="${name}"]`)
    map.set(item.id, {
      item,
      g,
      label,
      line: el('line'),
      dot: el('dot'),
      ring: el('ring'),
      tickA: el('tick-a'),
      tickB: el('tick-b'),
      stem: el('stem'),
      value: label.querySelector('[data-el="value"]'),
      valueText: item.detail,
      visible: false,
      measuredAt: -1,
      labelW: 0,
      labelH: 0,
    })
  }
  return map
}

function setVisible(node, visible) {
  if (node.visible === visible) return
  node.visible = visible
  const v = visible ? 'visible' : 'hidden'
  node.g.style.visibility = v
  node.label.style.visibility = v
}

const attrs = (el, values) => {
  for (const key in values) el.setAttribute(key, values[key])
}

function render(node, entry, W, H, compact) {
  const r = entry.r ?? 0
  if (r <= 0.001 || !entry.a) {
    setVisible(node, false)
    return
  }
  setVisible(node, true)

  if (node.measuredAt !== W) {
    node.labelW = node.label.offsetWidth
    node.labelH = node.label.offsetHeight
    node.measuredAt = W
  }

  const draw = clamp(r * 1.8)
  const reveal = progressIn(r, 0.45, 1)
  const k = compact ? 0.6 : 1
  const hidden = (1 - reveal) * 100

  if (node.item.type === 'span') {
    const [ax, ay] = entry.a
    const [bx, by] = entry.b
    attrs(node.line, { x1: ax, y1: ay, x2: bx, y2: by })
    const len = Math.hypot(bx - ax, by - ay) || 1
    const tx = (-(by - ay) / len) * 6
    const ty = ((bx - ax) / len) * 6
    attrs(node.tickA, { x1: ax - tx, y1: ay - ty, x2: ax + tx, y2: ay + ty })
    attrs(node.tickB, { x1: bx - tx, y1: by - ty, x2: bx + tx, y2: by + ty })
    const mx = (ax + bx) / 2
    const my = (ay + by) / 2
    const [ox, oy] = entry.offset ?? node.item.offset ?? [0, -64]
    const lx = mx + ox * k
    const ly = Math.max(TOP_CLEAR + node.labelH, my + oy * k)
    node.stem.setAttribute('points', `${mx},${my} ${lx},${ly}`)
    node.tickA.style.opacity = draw
    node.tickB.style.opacity = draw
    node.stem.style.opacity = reveal
    node.label.style.transform = `translate3d(${lx}px, ${ly - 8}px, 0) translate(-50%, -100%)`
    node.label.style.textAlign = 'center'
    node.label.style.clipPath = `inset(0 ${hidden / 2}% 0 ${hidden / 2}%)`
  } else {
    const [ax, ay] = entry.a
    let [dx, dy] = entry.offset ?? node.item.offset ?? [160, -80]
    dx *= k
    dy *= k
    // Keep the authored side if the label fits there, else take the side with
    // more room, then pull the label in so it never leaves the frame.
    const limit = W - (compact ? EDGE_RIGHT_COMPACT : EDGE_RIGHT)
    const room = node.labelW + 12
    const fitsRight = ax + Math.abs(dx) + room <= limit
    const fitsLeft = ax - Math.abs(dx) - room >= EDGE
    const preferRight = dx >= 0
    let goRight = preferRight
    if (!(preferRight ? fitsRight : fitsLeft)) {
      if (preferRight ? fitsLeft : fitsRight) goRight = !preferRight
      else goRight = ax < (EDGE + limit) / 2
    }
    if (goRight !== preferRight) dx = -dx
    // The frame edge is applied last, so it wins when a label is too wide for
    // either side; the label then sits across the anchor, above or below it.
    let lx = ax + dx
    lx = goRight ? Math.min(Math.max(lx, ax + 12), limit - room) : Math.max(Math.min(lx, ax - 12), EDGE + room)
    dx = lx - ax

    const half = node.labelH / 2 + 4
    if (ay + dy - half < TOP_CLEAR) dy = Math.abs(dy)
    else if (ay + dy + half > H - BOTTOM_CLEAR) dy = -Math.abs(dy)
    const ly = ay + dy
    const kneeX = ax + Math.sign(dx || 1) * Math.min(Math.abs(dy), Math.abs(dx) * 0.6)
    node.line.setAttribute('points', `${ax},${ay} ${kneeX},${ly} ${lx},${ly}`)
    attrs(node.dot, { cx: ax, cy: ay, r: 2.5 * clamp(r * 4) })
    attrs(node.ring, { cx: ax, cy: ay })

    const right = !goRight
    node.label.style.transform = right
      ? `translate3d(${lx - 12}px, ${ly}px, 0) translate(-100%, -50%)`
      : `translate3d(${lx + 12}px, ${ly}px, 0) translate(0, -50%)`
    node.label.style.textAlign = right ? 'right' : 'left'
    node.label.style.clipPath = right ? `inset(0 0 0 ${hidden}%)` : `inset(0 ${hidden}% 0 0)`
  }

  node.line.style.strokeDashoffset = 1 - draw
  node.label.style.opacity = reveal

  if (entry.value != null && entry.value !== node.valueText) {
    node.value.textContent = entry.value
    node.valueText = entry.value
  }
}
