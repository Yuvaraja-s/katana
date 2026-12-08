import { useEffect, useRef, useState } from 'react'
import AnnotationLayer from './AnnotationLayer'
import { frameToScreen, screenToFrame } from '../../lib/cover'
import { isAnnotateMode } from '../../lib/motion'
import { revealAt, sampleTrack } from '../../lib/tracks'

const REFERENCE_WIDTH = 1920
const NARROW = 768

/**
 * The callout as authored for what is on screen. On the footage, `video` overrides
 * apply and `video: false` hides it; `drawn: false` hides it on the stand-in, and
 * `narrow: false` on screens under 768px wide.
 */
function specFor(item, c) {
  if (item.narrow === false && c.W < NARROW) return null
  if (c.source !== 'video') return item.drawn === false ? null : item
  if (item.video === false) return null
  return item.video ? { ...item, ...item.video } : item
}

function entryFor(authored, c) {
  const item = specFor(authored, c)
  if (!item) return { id: authored.id, r: 0 }
  const r = revealAt(c.t, item.at)
  if (r <= 0) return { id: item.id, r: 0 }
  const onScreen = ([x, y]) => x >= 0 && x <= c.W && y >= 0 && y <= c.H

  if (item.type === 'span') {
    const fa = sampleTrack(item.from, c.t)
    const fb = sampleTrack(item.to, c.t)
    const a = frameToScreen(c.rect, fa)
    const b = frameToScreen(c.rect, fb)
    if (!onScreen(a) || !onScreen(b)) return { id: item.id, r: 0 }
    const px = Math.hypot((fb[0] - fa[0]) * c.frame.width, (fb[1] - fa[1]) * c.frame.height)
    const value = item.live ? item.live((px * REFERENCE_WIDTH) / c.frame.width) : undefined
    return { id: item.id, r, a, b, value, offset: item.offset }
  }

  const a = frameToScreen(c.rect, sampleTrack(item.track, c.t))
  if (!onScreen(a)) return { id: item.id, r: 0 }
  return { id: item.id, r, a, offset: item.offset }
}

/** Callouts pinned to points in the source frame, in step with video time. */
export default function SceneAnnotations({ ctrl }) {
  const layer = useRef(null)
  const items = ctrl.scene.annotations
  const [annotate] = useState(isAnnotateMode)

  useEffect(
    () =>
      ctrl.subscribe((c) => {
        layer.current?.update(
          items.map((item) => entryFor(item, c)),
          c.W,
          c.H,
        )
      }),
    [ctrl, items],
  )

  return (
    <>
      <AnnotationLayer ref={layer} items={items} className="z-20" />
      <ul className="sr-only">
        {items.map((item) => (
          <li key={item.id}>
            {item.label} ({item.kanji}): {item.detail}
          </li>
        ))}
      </ul>
      {annotate && <AnnotatePicker ctrl={ctrl} />}
    </>
  )
}

/**
 * Open the site with ?annotate to author tracks: a crosshair reads out
 * [t, x, y] in frame coordinates and a click copies it.
 */
function AnnotatePicker({ ctrl }) {
  const root = useRef(null)
  const [point, setPoint] = useState(null)

  const read = (event) => {
    const box = root.current.getBoundingClientRect()
    const px = event.clientX - box.left
    const py = event.clientY - box.top
    const [x, y] = screenToFrame(ctrl.rect, [px, py])
    return { px, py, text: `[${ctrl.t.toFixed(3)}, ${x.toFixed(4)}, ${y.toFixed(4)}]` }
  }

  return (
    <div
      ref={root}
      className="absolute inset-0 z-50 cursor-crosshair"
      onPointerMove={(event) => setPoint(read(event))}
      onPointerLeave={() => setPoint(null)}
      onClick={(event) => {
        const { text } = read(event)
        navigator.clipboard?.writeText(text).catch(() => {})
        console.log(`[katana] ${ctrl.scene.id} keyframe`, text)
      }}
    >
      {point && (
        <>
          <div className="absolute inset-y-0 w-px bg-enji/70" style={{ left: point.px }} />
          <div className="absolute inset-x-0 h-px bg-enji/70" style={{ top: point.py }} />
          <div
            className="timecode absolute bg-black/80 px-2 py-1 text-bone"
            style={{ left: point.px + 10, top: point.py + 10 }}
          >
            {point.text} click to copy
          </div>
        </>
      )}
    </div>
  )
}
