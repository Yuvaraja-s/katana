import { useEffect, useRef } from 'react'
import { timecode } from '../../lib/tracks'

const TICKS = Array.from({ length: 11 }, (_, i) => i * 10)

/** The film's transport: timecode, a scrub track with a red playhead, and the shot's name. */
export default function Transport({ ctrl }) {
  const root = useRef(null)
  const { scene } = ctrl

  useEffect(() => {
    const el = root.current
    const fill = el.querySelector('[data-fill]')
    const head = el.querySelector('[data-head]')
    const tc = el.querySelector('[data-timecode]')
    let lastCode = ''
    let lastBuffering = false

    return ctrl.subscribe((c) => {
      fill.style.transform = `scaleX(${c.t})`
      head.style.transform = `translateX(${c.t * 100}%)`
      const code = timecode(c.t * c.duration)
      if (code !== lastCode) {
        tc.textContent = code
        lastCode = code
      }
      if (c.buffering !== lastBuffering) {
        el.toggleAttribute('data-buffering', c.buffering)
        lastBuffering = c.buffering
      }
    })
  }, [ctrl])

  return (
    <div ref={root} className="transport flex items-center gap-4 md:gap-7" aria-hidden="true">
      <span data-timecode className="timecode text-bone/85">
        00:00:00:00
      </span>

      <div className="relative h-3 flex-1">
        <div className="absolute inset-x-0 top-1/2 h-px bg-bone/20" />
        {TICKS.map((tick) => (
          <span
            key={tick}
            className={`absolute top-1/2 w-px -translate-y-1/2 bg-bone/30 ${tick % 50 === 0 ? 'h-2.5' : 'h-1.5'}`}
            style={{ left: `${tick}%` }}
          />
        ))}
        <div
          data-fill
          className="absolute inset-x-0 top-1/2 h-px origin-left bg-bone/85"
          style={{ transform: 'scaleX(0)' }}
        />
        <div data-head className="absolute inset-0" style={{ transform: 'translateX(0%)' }}>
          <span className="absolute -top-1 left-0 h-5 w-px bg-enji" />
        </div>
      </div>

      <span className="transport__buffering ui text-ash opacity-0 transition-opacity duration-300">Buffering</span>
      <span className="hidden items-baseline gap-2 sm:flex">
        <span className="font-mincho text-sm text-bone/85" lang="ja">
          {scene.kanji}
        </span>
        <span className="ui text-bone/60">{scene.title}</span>
      </span>
    </div>
  )
}
