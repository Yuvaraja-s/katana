import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/gsap'
import { prefersReducedMotion } from '../lib/motion'
import { WAY_LINES } from '../data/film'
import SplitText from '../components/SplitText'

const PROVERB = '勝負は、刀を抜く前に決まっている。'

/**
 * The film's thesis in oversized type. Each line tightens from wide tracking
 * and fills in letter by letter as it crosses the screen; the Japanese runs
 * alongside in a vertical column.
 */
export default function Way() {
  const root = useRef(null)

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      const reduced = prefersReducedMotion()
      const scrub = reduced ? true : 0.6

      q('[data-way-line]').forEach((line) => {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: line, start: 'top 92%', end: 'top 48%', scrub },
        })
        tl.fromTo(
          line.querySelectorAll('[data-char]'),
          { opacity: 0.1 },
          { opacity: 1, duration: 0.6, stagger: { amount: 0.4 } },
          0,
        )
        if (!reduced) tl.fromTo(line, { letterSpacing: '0.16em' }, { letterSpacing: '-0.02em', duration: 1 }, 0)
      })

      gsap.fromTo(
        q('[data-proverb] [data-char]'),
        { opacity: 0, yPercent: reduced ? 0 : -40 },
        {
          opacity: 1,
          yPercent: 0,
          stagger: 0.06,
          ease: 'none',
          scrollTrigger: { trigger: q('[data-way-lines]')[0], start: 'top 75%', end: 'bottom 60%', scrub },
        },
      )

      gsap.fromTo(
        q('[data-note]'),
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, ease: 'none', scrollTrigger: { trigger: q('[data-note]')[0], start: 'top 90%', end: 'top 65%', scrub } },
      )
    },
    { scope: root },
  )

  return (
    <section id="way" ref={root} aria-labelledby="way-title" className="relative bg-black px-(--gutter) pt-[26vh] pb-[20vh]">
      <div className="grid grid-cols-12 gap-x-4 md:gap-x-6">
        <h2
          id="way-title"
          data-way-lines
          className="col-span-12 font-mincho text-[clamp(2.4rem,10.4vw,11rem)] leading-[0.98] font-normal md:col-span-10"
        >
          {WAY_LINES.map((line) => (
            <SplitText
              key={line.text}
              text={line.text}
              data-way-line
              className="block pl-[calc(var(--indent)*4%)] whitespace-nowrap md:pl-[calc(var(--indent)*10%)]"
              style={{ '--indent': line.indent }}
            />
          ))}
        </h2>

        <aside className="col-span-12 mt-16 flex justify-end md:col-span-2 md:mt-0">
          <div className="md:sticky md:top-[18vh]">
            <SplitText
              as="p"
              lang="ja"
              cjk
              data-proverb
              text={PROVERB}
              className="tategaki h-[min(46vh,24rem)] font-mincho text-[clamp(1.125rem,1.6vw,1.625rem)] leading-[2] tracking-[0.3em] text-bone/85"
            />
          </div>
        </aside>
      </div>

      <div data-note className="mt-[18vh] grid grid-cols-12 gap-x-6">
        <div className="col-span-12 md:col-span-6 md:col-start-2 lg:col-span-5 lg:col-start-2">
          <h3 className="flex items-baseline gap-4 font-mincho text-[clamp(1.5rem,2.4vw,2.25rem)] leading-tight">
            Sen no sen
            <span lang="ja" className="text-[0.6em] text-enji">
              先の先
            </span>
          </h3>
          <p className="mt-5 max-w-[46ch] leading-[1.8] text-bone/70">
            Kendo teachers call it sen no sen: reading an opponent&rsquo;s intent and answering it before it
            becomes an attack. The cut you watched lasted a fraction of a second. The decision behind it took
            eleven winters.
          </p>
        </div>
      </div>
    </section>
  )
}
