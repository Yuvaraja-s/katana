import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { prefersReducedMotion } from '../lib/motion'
import SplitText from '../components/SplitText'

/** The black between the two shots: a title card that focuses in and out as it passes. */
export default function Intertitle() {
  const root = useRef(null)

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      const reduced = prefersReducedMotion()
      const chars = q('[data-line] [data-char]')
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'bottom 20%', scrub: reduced ? true : 0.8 },
      })
      tl.fromTo(
        q('[data-kanji]'),
        { autoAlpha: 0, filter: reduced ? 'none' : 'blur(22px)', letterSpacing: '0.6em' },
        { autoAlpha: 1, filter: 'blur(0px)', letterSpacing: '0.18em', duration: 0.35, ease: 'power2.out' },
        0,
      )
        .fromTo(
          chars,
          { opacity: 0, yPercent: reduced ? 0 : 60 },
          { opacity: 1, yPercent: 0, duration: 0.2, stagger: { amount: 0.18 }, ease: 'power2.out' },
          0.18,
        )
        .fromTo(q('[data-meta]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.4)
        .to(q('[data-card]'), { autoAlpha: 0, filter: reduced ? 'none' : 'blur(14px)', duration: 0.25 }, 0.75)
    },
    { scope: root },
  )

  return (
    <section ref={root} aria-label="Shot two" className="relative h-[170vh] bg-black">
      <div className="sticky top-0 grid h-svh place-items-center px-(--gutter)">
        <div data-card className="flex items-center gap-8 md:gap-14">
          <p
            data-kanji
            lang="ja"
            className="tategaki font-mincho text-[clamp(4rem,15vh,9rem)] leading-none text-bone"
          >
            川辺
          </p>
          <div>
            <SplitText
              as="p"
              data-line
              text={'The river,\npast midnight.'}
              className="font-mincho text-[clamp(1.75rem,4vw,3.75rem)] leading-[1.1]"
            />
            <p data-meta className="ui mt-6 text-ash">
              Shot 2 of 2
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
