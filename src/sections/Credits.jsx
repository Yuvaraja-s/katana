import { Fragment, useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { prefersReducedMotion } from '../lib/motion'
import { scrollToTop } from '../lib/scroll'
import { CREDITS } from '../data/film'

/** End credits on a centre axis, the closing seal, and a way back to the first frame. */
export default function Credits() {
  const root = useRef(null)

  useGSAP(
    () => {
      const reduced = prefersReducedMotion()
      gsap.utils.toArray('[data-roll]', root.current).forEach((row) => {
        gsap.fromTo(
          row,
          { autoAlpha: 0, y: reduced ? 0 : 18 },
          {
            autoAlpha: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: { trigger: row, start: 'top 94%', end: 'top 72%', scrub: reduced ? true : 0.5 },
          },
        )
      })
    },
    { scope: root },
  )

  return (
    <footer id="credits" ref={root} className="relative bg-black px-(--gutter) pt-[24vh] pb-10">
      <div data-roll className="text-center">
        <p className="font-mincho text-[clamp(2.5rem,6vw,5rem)] leading-none">Katana</p>
        <p className="ui mt-4 text-ash">A film in two shots</p>
      </div>

      <dl className="mx-auto mt-[14vh] grid max-w-2xl grid-cols-2 items-baseline gap-x-8 gap-y-5 md:gap-x-12">
        {CREDITS.map((credit) => (
          <Fragment key={credit.role}>
            <dt data-roll className="ui text-right text-ash">
              {credit.role}
            </dt>
            <dd data-roll className="font-mincho text-[1.0625rem] text-bone/90">
              {credit.name}
            </dd>
          </Fragment>
        ))}
      </dl>

      <div data-roll className="mt-[22vh] flex flex-col items-center gap-10">
        <span lang="ja" aria-label="The end" className="seal size-20 text-[2.6rem]">
          終
        </span>
        <button
          type="button"
          onClick={() => scrollToTop()}
          className="nav-link ui"
        >
          Watch again from the first frame
        </button>
      </div>

      <div className="ui mt-[16vh] flex flex-col gap-2 text-ash sm:flex-row sm:justify-between">
        <span>© 2026 Katana</span>
        <span>Directed by your scroll</span>
      </div>
    </footer>
  )
}
