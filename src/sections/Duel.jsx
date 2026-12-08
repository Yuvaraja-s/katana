import { useEffect, useRef, useState } from 'react'
import { createSceneController } from '../lib/sceneController'
import { prefersReducedMotion, progressIn } from '../lib/motion'
import { useSceneTimeline } from '../hooks/useSceneTimeline'
import { addCues } from '../lib/cues'
import { SCENES } from '../data/film'
import SplitText from '../components/SplitText'
import SceneMedia from '../components/cinema/SceneMedia'
import SceneAnnotations from '../components/cinema/SceneAnnotations'
import Transport from '../components/cinema/Transport'
import InkDuel from '../components/fallback/InkDuel'

/** Full-width space between Japanese words. */
const IDEOGRAPHIC_SPACE = String.fromCharCode(0x3000)
const scene = SCENES.duel
const [VIDEO_IN, VIDEO_OUT] = scene.videoRange
/** Timeline position of a moment given in video time. */
const atVideo = (t) => VIDEO_IN + t * (VIDEO_OUT - VIDEO_IN)
/** Timeline span over which the frame comes into focus, and the blur it starts from. */
const FOCUS_IN = [0.03, 0.11]
const FOCUS_FROM = 14 // px

/**
 * Shot two. Opens from black along a red hairline that splits into the frame's
 * top and bottom edges, then plays the duel; the cut is marked by a flash, a
 * slash across the frame and 斬.
 */
export default function Duel() {
  const root = useRef(null)
  const stage = useRef(null)
  const [ctrl] = useState(() => createSceneController(scene))

  // Blur to focus as the frame opens, worked out from the scene's progress rather
  // than a tween callback: a jump straight into the shot can skip callbacks and
  // leave the frame blurred. Cleared to "none" once sharp, so the video is not filtered.
  useEffect(() => {
    if (prefersReducedMotion()) return
    const media = stage.current.querySelector('[data-media]')
    let last
    const off = ctrl.subscribe(({ p }) => {
      const rest = 1 - progressIn(p, ...FOCUS_IN)
      const px = FOCUS_FROM * rest * rest // power2.out
      const value = px > 0.05 ? `blur(${px.toFixed(1)}px)` : ''
      if (value === last) return
      last = value
      media.style.filter = value
    })
    return () => {
      off()
      media.style.filter = ''
    }
  }, [ctrl])

  useSceneTimeline(root, stage, ctrl, {
    id: scene.id,
    length: scene.length,
    build: (tl, { reduced, q }) => {
      const [top, bottom] = q('[data-edge]')
      const media = q('[data-media]')[0]
      const half = () => window.innerHeight / 2

      // Mask transition: a hairline cut opens into the frame.
      tl.fromTo([top, bottom], { scaleX: 0 }, { scaleX: 1, duration: 0.035, ease: 'power2.inOut' }, 0)
        .fromTo(
          q('[data-reveal]'),
          { clipPath: 'inset(50% 0% 50% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.07, ease: 'power2.inOut' },
          0.03,
        )
        .fromTo(top, { y: 0 }, { y: () => -half(), duration: 0.07, ease: 'power2.inOut' }, 0.03)
        .fromTo(bottom, { y: 0 }, { y: () => half(), duration: 0.07, ease: 'power2.inOut' }, 0.03)
        .to([top, bottom], { opacity: 0, duration: 0.02 }, 0.09)

      tl.fromTo(q('[data-chrome]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.07)
      addCues(tl, q, scene.cues, reduced)

      // The cut.
      const strike = atVideo(scene.strike)
      tl.fromTo(q('[data-cut]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.012, ease: 'power3.in' }, strike - 0.004)
        .to(q('[data-cut-group]'), { opacity: 0, duration: 0.05 }, atVideo(0.76))
        .fromTo(q('[data-flash]'), { opacity: 0 }, { opacity: reduced ? 0.25 : 0.9, duration: 0.004 }, strike + 0.006)
        .to(q('[data-flash]'), { opacity: 0, duration: 0.026, ease: 'power2.out' }, strike + 0.01)
        .fromTo(
          q('[data-zan]'),
          { autoAlpha: 0, scale: reduced ? 1 : 1.3, filter: reduced ? 'none' : 'blur(24px)' },
          { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.025, ease: 'power3.out' },
          strike + 0.012,
        )
        .to(q('[data-zan]'), { autoAlpha: 0, scale: 0.96, duration: 0.04 }, atVideo(0.79))
      if (!reduced) {
        tl.to(media, { keyframes: { x: [0, 12, -9, 6, -3, 0] }, duration: 0.022 }, strike + 0.006)
      }

      tl.to(q('[data-chrome]'), { autoAlpha: 0, duration: 0.04 }, 0.95)
      tl.to(q('[data-fade]'), { opacity: 1, duration: 0.05 }, 0.95)
    },
  })

  return (
    <section id="duel" ref={root} data-landing="0.1" aria-labelledby="duel-title" className="relative">
      <div ref={stage} className="relative h-svh w-full overflow-hidden bg-black">
        <h2 id="duel-title" className="sr-only">
          {scene.title}
        </h2>
        <p className="sr-only">{scene.description}</p>

        <div data-reveal className="absolute inset-0" style={{ clipPath: 'inset(50% 0% 50% 0%)' }}>
          <div data-media className="absolute inset-0">
            <SceneMedia ctrl={ctrl} Fallback={InkDuel} />
          </div>
          <div className="scrim-top pointer-events-none absolute inset-0 z-10" />
          <div className="scrim-bottom pointer-events-none absolute inset-0 z-10" />
          <SceneAnnotations ctrl={ctrl} />
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-30" aria-hidden="true">
          <span data-edge className="absolute inset-x-0 h-px origin-left bg-enji" />
          <span data-edge className="absolute inset-x-0 h-px origin-right bg-enji" />
        </div>

        <svg data-cut-group className="pointer-events-none absolute inset-0 z-30 size-full" aria-hidden="true">
          <line
            data-cut
            x1="6%"
            y1="82%"
            x2="94%"
            y2="22%"
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset="1"
            stroke="#9d2933"
            strokeWidth="1.5"
          />
        </svg>

        <div data-flash className="pointer-events-none absolute inset-0 z-30 bg-[#f6efe9] opacity-0" />

        <div data-zan className="pointer-events-none invisible absolute inset-0 z-30 grid place-items-center" aria-hidden="true">
          <span lang="ja" className="font-mincho text-[min(52vh,88vw,34rem)] leading-none text-bone [text-shadow:0_0_80px_rgb(157_41_51/0.6)]">
            斬
          </span>
        </div>

        <div className="pointer-events-none absolute inset-x-(--gutter) bottom-[22%] z-30 md:top-[36%] md:bottom-auto">
          {scene.cues.map((cue, index) => (
            <SplitText
              key={index}
              as="p"
              data-cue={index}
              text={cue.text}
              className="invisible absolute bottom-0 left-0 font-mincho text-[clamp(1.75rem,3.6vw,3.6rem)] leading-[1.12] tracking-[-0.01em] md:top-0 md:bottom-auto"
            />
          ))}
        </div>

        <div data-chrome className="pointer-events-none invisible absolute inset-0 z-30">
          <div className="absolute top-[16vh] right-(--gutter) flex flex-col items-center gap-6">
            <p lang="ja" className="tategaki font-mincho text-[15px] tracking-[0.5em] text-bone/85">
              {scene.act}{IDEOGRAPHIC_SPACE}{scene.kanji}
            </p>
            <span className="block h-24 w-px bg-bone/30" />
          </div>
          <div className="absolute inset-x-(--gutter) bottom-6">
            <Transport ctrl={ctrl} />
          </div>
        </div>

        <div data-fade className="pointer-events-none absolute inset-0 z-40 bg-black opacity-0" />
      </div>
    </section>
  )
}
