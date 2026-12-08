import { useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { createSceneController } from '../lib/sceneController'
import { useSceneTimeline } from '../hooks/useSceneTimeline'
import { addCues } from '../lib/cues'
import { on } from '../lib/stage'
import { prefersReducedMotion } from '../lib/motion'
import { SCENES } from '../data/film'
import SplitText from '../components/SplitText'
import SceneMedia from '../components/cinema/SceneMedia'
import SceneAnnotations from '../components/cinema/SceneAnnotations'
import Transport from '../components/cinema/Transport'
import InkWanderer from '../components/fallback/InkWanderer'

/** Full-width space between Japanese words. */
const IDEOGRAPHIC_SPACE = String.fromCharCode(0x3000)
const scene = SCENES.wanderer

/** Shot one, the hero: the title, then a rōnin under the moon, scrubbed by scroll. */
export default function Wanderer() {
  const root = useRef(null)
  const stage = useRef(null)
  const [ctrl] = useState(() => createSceneController(scene))

  useSceneTimeline(root, stage, ctrl, {
    id: scene.id,
    length: scene.length,
    build: (tl, { reduced, q }) => {
      // The title tracks out as the shot starts rolling.
      tl.to(
        q('[data-title]'),
        { letterSpacing: '0.3em', opacity: 0, yPercent: -16, filter: reduced ? 'none' : 'blur(8px)', duration: 0.13 },
        0.01,
      )
      tl.to(q('[data-hint]'), { autoAlpha: 0, duration: 0.04 }, 0)
      addCues(tl, q, scene.cues, reduced)
      tl.to(q('[data-chrome]'), { autoAlpha: 0, duration: 0.05 }, 0.92)
      tl.to(q('[data-fade]'), { opacity: 1, duration: 0.07 }, 0.93)
    },
  })

  // The one time-based moment: the preloader cuts open and the shot comes into focus.
  useGSAP(
    (_, contextSafe) => {
      const q = gsap.utils.selector(root)
      const reduced = prefersReducedMotion()
      const chars = q('[data-title] [data-char]')
      gsap.set(chars, { yPercent: 118 })
      gsap.set(q('[data-intro]'), { autoAlpha: 0 })
      if (!reduced) gsap.set(q('[data-media]'), { scale: 1.12, filter: 'blur(18px)' })

      const play = contextSafe(() => {
        const tl = gsap.timeline()
        if (!reduced) {
          tl.to(q('[data-media]'), { scale: 1, filter: 'blur(0px)', duration: 2.6, ease: 'power3.out', clearProps: 'filter' }, 0)
        }
        tl.to(chars, { yPercent: 0, duration: reduced ? 0.01 : 1.6, stagger: 0.07, ease: 'expo.out' }, reduced ? 0 : 0.5)
        tl.to(q('[data-intro]'), { autoAlpha: 1, duration: 1.2, stagger: 0.12, ease: 'power2.out' }, reduced ? 0 : 1.3)
      })
      return on('intro', play)
    },
    { scope: root },
  )

  return (
    <section id="wanderer" ref={root} aria-labelledby="film-title" className="relative">
      <div ref={stage} className="relative h-svh w-full overflow-hidden bg-black">
        <div data-media className="absolute inset-0">
          <SceneMedia ctrl={ctrl} Fallback={InkWanderer} />
        </div>

        <div className="scrim-top pointer-events-none absolute inset-0 z-10" />
        <div className="scrim-bottom pointer-events-none absolute inset-0 z-10" />
        <div className="scrim-left pointer-events-none absolute inset-0 z-10 hidden md:block" />

        <SceneAnnotations ctrl={ctrl} />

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

        <h1
          id="film-title"
          data-title
          className="pointer-events-none absolute bottom-[13vh] left-(--gutter) z-30 font-mincho text-[clamp(5rem,21vw,22rem)] leading-[0.8] font-medium tracking-[-0.035em] md:bottom-[11vh]"
        >
          <SplitText text="Katana" mask />
        </h1>

        <div data-chrome className="pointer-events-none absolute inset-0 z-30">
          <div data-intro className="absolute top-[16vh] right-(--gutter) flex flex-col items-center gap-6">
            <p lang="ja" className="tategaki font-mincho text-[15px] tracking-[0.5em] text-bone/85">
              {scene.act}{IDEOGRAPHIC_SPACE}{scene.kanji}
            </p>
            <span className="block h-24 w-px bg-bone/30" />
          </div>

          <div data-hint className="absolute right-(--gutter) bottom-24 hidden md:block">
            <div data-intro className="flex flex-col items-center gap-3">
              <span className="ui text-bone/70">Scroll to play</span>
              <span className="scroll-hint-line block h-12 w-px bg-bone/60" />
            </div>
          </div>

          <div data-intro className="absolute inset-x-(--gutter) bottom-6">
            <Transport ctrl={ctrl} />
          </div>
        </div>

        <p className="sr-only">{scene.description}</p>
        <div data-fade className="pointer-events-none absolute inset-0 z-40 bg-black opacity-0" />
      </div>
    </section>
  )
}
