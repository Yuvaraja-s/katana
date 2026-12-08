import { useEffect, useMemo, useRef } from 'react'
import { PARTS_X, SHINOGI, YOKOTE, bladeLinePath, bladeOutlinePath, bladePoint, edgeAt, hamonAt, spineAt } from '../../lib/blade'
import { progressIn } from '../../lib/motion'
import { revealAt } from '../../lib/tracks'
import { PART_ANCHORS } from './anchors'

const VIEW = { x: 80, y: 60, w: 1880, h: 400 }

/**
 * The blade section without WebGL: the same sword as a line drawing that
 * draws itself along the scroll, with the same callouts.
 */
export default function BladeBlueprint({ clock, layerRef, parts }) {
  const svg = useRef(null)

  const paths = useMemo(() => {
    const [yx1, yy1] = spineAt(YOKOTE)
    const [yx2, yy2] = edgeAt(YOKOTE)
    const [t0, t1] = PARTS_X.tsuka
    let wrap = ''
    for (let x = t0; x < t1; x += 48) wrap += `M${x} 227 L${x + 24} 261 L${x + 48} 227 `
    for (let x = t0; x < t1; x += 48) wrap += `M${x} 261 L${x + 24} 227 L${x + 48} 261 `
    return {
      outline: bladeOutlinePath(),
      shinogi: bladeLinePath(SHINOGI, { to: YOKOTE }),
      hamon: bladeLinePath(hamonAt, { samples: 260 }),
      yokote: `M${yx1} ${yy1} L${yx2} ${yy2}`,
      tsuka: `M${t0} 227 H${t1} V261 H${t0} Z`,
      wrap,
      kashira: `M${PARTS_X.kashira[1]} 225 H${PARTS_X.kashira[0] + 6} Q${PARTS_X.kashira[0] - 4} 244 ${PARTS_X.kashira[0] + 6} 263 H${PARTS_X.kashira[1]} Z`,
      tsuba: `M${PARTS_X.tsuba[0]} 172 H${PARTS_X.tsuba[1]} V316 H${PARTS_X.tsuba[0]} Z`,
      habaki: `M${PARTS_X.habaki[0]} 221 L${PARTS_X.habaki[1]} 224 L${PARTS_X.habaki[1]} 264 L${PARTS_X.habaki[0]} 267 Z`,
      nagasa: [bladePoint(0, 0)[0], spineAt(1)[0]],
    }
  }, [])

  useEffect(() => {
    const el = svg.current
    const draws = el.querySelectorAll('[data-draw]')
    const late = el.querySelectorAll('[data-late]')
    let size = { W: el.clientWidth, H: el.clientHeight }
    const ro = new ResizeObserver(() => {
      size = { W: el.clientWidth, H: el.clientHeight }
      clock.emit()
    })
    ro.observe(el)

    const off = clock.subscribe(({ p }) => {
      const drawn = 1 - progressIn(p, 0.03, 0.4)
      draws.forEach((path) => {
        path.style.strokeDashoffset = drawn
      })
      const lateDrawn = 1 - progressIn(p, 0.82, 0.92)
      late.forEach((path) => {
        path.style.strokeDashoffset = lateDrawn
      })

      const { W, H } = size
      const scale = Math.min(W / VIEW.w, H / VIEW.h)
      const ox = (W - VIEW.w * scale) / 2 - VIEW.x * scale
      const oy = (H - VIEW.h * scale) / 2 - VIEW.y * scale
      layerRef.current?.update(
        parts.map((part) => {
          const r = revealAt(p, part.at)
          const [x, y] = PART_ANCHORS[part.id]
          return r > 0 ? { id: part.id, r, a: [ox + x * scale, oy + y * scale] } : { id: part.id, r: 0 }
        }),
        W,
        H,
      )
    })
    return () => {
      ro.disconnect()
      off()
    }
  }, [clock, layerRef, parts])

  const line = { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1, vectorEffect: 'non-scaling-stroke' }
  const [n0, n1] = paths.nagasa

  return (
    <svg
      ref={svg}
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 size-full"
      fill="none"
      stroke="#e8e4dc"
      strokeWidth="1"
      role="img"
      aria-label="Line drawing of a katana, from pommel to point"
    >
      <path d="M90 244 H1950" strokeOpacity="0.18" strokeDasharray="10 6" vectorEffect="non-scaling-stroke" />
      <path data-draw d={paths.outline} {...line} />
      <path data-draw d={paths.shinogi} strokeOpacity="0.6" {...line} />
      <path data-draw d={paths.yokote} strokeOpacity="0.6" {...line} />
      <path data-draw d={paths.hamon} stroke="#9d2933" {...line} />
      <path data-draw d={paths.kashira} {...line} />
      <path data-draw d={paths.tsuka} {...line} />
      <path data-draw d={paths.wrap} strokeOpacity="0.45" {...line} />
      <path data-draw d={paths.tsuba} {...line} />
      <path data-draw d={paths.habaki} {...line} />
      <circle data-draw cx="470" cy="244" r="5" {...line} />
      <path data-late d={`M${n0} 420 H${n1} M${n0} 412 V428 M${n1} 412 V428`} strokeOpacity="0.6" {...line} />
    </svg>
  )
}
