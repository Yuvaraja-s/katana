import { Fragment, Suspense, lazy, useRef, useState } from 'react'
import { createClock } from '../lib/sceneController'
import { useSceneTimeline } from '../hooks/useSceneTimeline'
import { useNearViewport } from '../hooks/useNearViewport'
import { hasWebGL } from '../lib/motion'
import { BLADE_PARTS, BLADE_SPECS } from '../data/film'
import SplitText from '../components/SplitText'
import AnnotationLayer from '../components/cinema/AnnotationLayer'
import ErrorBoundary from '../components/ErrorBoundary'
import BladeBlueprint from '../components/blade/BladeBlueprint'

const KatanaCanvas = lazy(() => import('../components/blade/KatanaCanvas'))

/**
 * The blade, part by part. A real-time 3D katana draws itself as a line
 * drawing, turns to steel, and the camera tracks from pommel to point while
 * callouts attach to each part. Without WebGL it plays as a blueprint.
 */
export default function Anatomy() {
  const root = useRef(null)
  const stage = useRef(null)
  const layer = useRef(null)
  const [clock] = useState(createClock)
  const [webgl] = useState(hasWebGL)
  const near = useNearViewport(root)

  useSceneTimeline(root, stage, clock, {
    id: 'blade',
    length: 3.6,
    build: (tl, { reduced, q }) => {
      tl.fromTo(
        q('[data-heading] [data-char]'),
        { yPercent: 118 },
        { yPercent: 0, duration: 0.06, stagger: { amount: 0.04 }, ease: 'power3.out' },
        0.01,
      )
        .fromTo(q('[data-copy]'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.06)
        .to(q('[data-intro-block]'), { autoAlpha: 0, y: -20, filter: reduced ? 'none' : 'blur(6px)', duration: 0.04 }, 0.32)
        .fromTo(
          q('[data-spec]'),
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.03, stagger: 0.008 },
          0.88,
        )
    },
  })

  const blueprint = <BladeBlueprint clock={clock} layerRef={layer} parts={BLADE_PARTS} />

  return (
    <section id="blade" ref={root} data-landing="0.14" aria-labelledby="blade-title" className="relative">
      <div ref={stage} className="relative h-svh w-full overflow-hidden bg-black">
        <div className="absolute inset-0">
          {near &&
            (webgl ? (
              <ErrorBoundary fallback={blueprint}>
                <Suspense fallback={null}>
                  <KatanaCanvas clock={clock} layerRef={layer} parts={BLADE_PARTS} />
                </Suspense>
              </ErrorBoundary>
            ) : (
              blueprint
            ))}
        </div>

        <AnnotationLayer ref={layer} items={BLADE_PARTS} className="z-20" />

        <div data-intro-block className="absolute top-[15vh] left-(--gutter) z-30 max-w-[34rem] pr-(--gutter)">
          <SplitText
            as="h2"
            id="blade-title"
            data-heading
            mask
            text="What he carries"
            className="font-mincho text-[clamp(2.6rem,6vw,6rem)] leading-[0.95] font-medium tracking-[-0.02em]"
          />
          <p data-copy className="invisible mt-6 max-w-[38ch] text-bone/70">
            A katana is the work of several hands. The smith forges the blade, a polisher draws out the temper
            line, and other craftsmen make the collar, the guard and the wrapped handle. Every part has a name.
          </p>
        </div>

        <dl className="absolute bottom-[8vh] left-(--gutter) z-30 grid max-w-[30rem] grid-cols-[auto_1fr] gap-x-8 gap-y-2.5 pr-(--gutter)">
          {BLADE_SPECS.map((spec) => (
            <Fragment key={spec.term}>
              <dt data-spec className="ui invisible flex items-baseline gap-2 text-ash">
                {spec.term}
                <span lang="ja" className="font-mincho text-xs">
                  {spec.kanji}
                </span>
              </dt>
              <dd data-spec className="invisible font-mincho text-[0.9375rem] leading-snug text-bone/90">
                {spec.value}
              </dd>
            </Fragment>
          ))}
        </dl>

        <ul className="sr-only">
          {BLADE_PARTS.map((part) => (
            <li key={part.id}>
              {part.label} ({part.kanji}): {part.detail}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
