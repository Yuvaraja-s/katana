import { useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { lockScroll } from '../lib/scroll'
import { emit } from '../lib/stage'
import { requestVideo, subscribeVideoProgress } from '../lib/media'
import { prefersReducedMotion } from '../lib/motion'

const MIN_DURATION = 1700
const GIVE_UP_AFTER = 20000

/**
 * Holds the curtain while the first shot downloads, counting real bytes. The
 * black lifts toward a faint red dawn as it fills, then the frame is cut open
 * along the progress line and the film begins.
 */
export default function Preloader({ scene }) {
  const root = useRef(null)
  const [done, setDone] = useState(false)

  useGSAP(
    (_, contextSafe) => {
      const reduced = prefersReducedMotion()
      const release = lockScroll()
      const q = gsap.utils.selector(root)
      const count = q('[data-count]')[0]
      const fill = q('[data-fill]')[0]
      const glows = q('[data-glow]')
      const started = performance.now()

      let fontsReady = !document.fonts
      let videoProgress = 0
      let videoSettled = false
      let creep = 0
      let shown = 0
      let finished = false

      document.fonts?.ready.then(() => {
        fontsReady = true
      })
      const offProgress = subscribeVideoProgress(scene.id, (value) => {
        videoProgress = value
      })
      requestVideo(scene.id, scene.sources).then(() => {
        videoSettled = true
      })
      // Slow networks: start with the drawn scene and let the video arrive later.
      const giveUp = setTimeout(() => {
        videoSettled = true
        fontsReady = true
      }, GIVE_UP_AFTER)

      const render = (value) => {
        count.textContent = String(Math.round(value * 100)).padStart(3, '0')
        fill.style.transform = `scaleX(${value})`
        glows.forEach((glow) => {
          glow.style.opacity = value
        })
      }

      const exit = contextSafe(() => {
        const tl = gsap.timeline({
          onComplete: () => {
            release()
            setDone(true)
            ScrollTrigger.refresh()
          },
        })
        if (reduced) {
          tl.add(() => emit('intro')).to(root.current, { autoAlpha: 0, duration: 0.4 })
          return
        }
        tl.to(q('[data-content] > *'), { autoAlpha: 0, y: -14, duration: 0.6, stagger: 0.06, ease: 'power2.in' }, 0.25)
          .to(fill, { backgroundColor: '#9d2933', duration: 0.3 }, '-=0.25')
          .add(() => emit('intro'))
          .to(q('[data-panel="top"]'), { yPercent: -100, duration: 1.6, ease: 'expo.inOut' }, '<')
          .to(q('[data-panel="bottom"]'), { yPercent: 100, duration: 1.6, ease: 'expo.inOut' }, '<')
          .to(q('[data-line]'), { autoAlpha: 0, scaleX: 1.2, duration: 0.7, ease: 'power2.out' }, '<0.35')
      })

      const tick = () => {
        // Without a Content-Length the bar creeps instead of standing still.
        if (!videoSettled && videoProgress === 0) creep = Math.min(0.8, creep + 0.0022)
        const video = videoSettled ? 1 : Math.max(videoProgress, creep)
        const target = 0.12 * (fontsReady ? 1 : 0) + 0.88 * video
        const pace = reduced ? 1 : Math.min(1, (performance.now() - started) / MIN_DURATION)
        const goal = Math.min(target, pace)
        shown += (goal - shown) * (reduced ? 1 : 0.1)
        if (goal >= 1 && shown > 0.997) shown = 1
        render(shown)
        if (shown === 1 && !finished) {
          finished = true
          gsap.ticker.remove(tick)
          exit()
        }
      }
      gsap.ticker.add(tick)

      return () => {
        gsap.ticker.remove(tick)
        offProgress()
        clearTimeout(giveUp)
        release()
      }
    },
    { scope: root },
  )

  if (done) return null

  return (
    <div ref={root} className="fixed inset-0 z-[100]" role="status" aria-label="Loading the film">
      <div data-panel="top" className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-black">
        <div
          data-glow
          className="absolute inset-x-0 bottom-0 h-full opacity-0 bg-[radial-gradient(ellipse_55%_70%_at_50%_100%,rgb(157_41_51/0.32),transparent_72%)]"
        />
      </div>
      <div data-panel="bottom" className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-black">
        <div
          data-glow
          className="absolute inset-x-0 top-0 h-full opacity-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_0%,rgb(157_41_51/0.22),transparent_72%)]"
        />
      </div>

      <div data-content className="absolute inset-0 px-(--gutter)">
        <div className="absolute top-6 left-(--gutter) flex items-center gap-3">
          <span className="seal">刀</span>
          <span className="font-mincho text-[1.0625rem] tracking-[0.04em]">Katana</span>
        </div>

        <p
          lang="ja"
          className="tategaki absolute top-[18vh] right-(--gutter) font-mincho text-sm tracking-[0.5em] text-bone/70"
        >
          抜刀の刻
        </p>

        <p
          data-count
          className="absolute bottom-1/2 left-(--gutter) mb-2 font-mincho text-[clamp(5.5rem,17vw,15rem)] leading-[0.78] tracking-[-0.03em] tabular-nums"
          aria-hidden="true"
        >
          000
        </p>

        <div className="absolute top-1/2 right-(--gutter) left-(--gutter) mt-5 flex items-baseline justify-between">
          <span className="ui text-bone/70">Loading the first shot</span>
          <span className="ui text-ash">Shot 1 of 2</span>
        </div>
      </div>

      <div data-line className="absolute top-1/2 right-0 left-0 h-px origin-center" aria-hidden="true">
        <div className="absolute inset-0 bg-bone/15" />
        <div data-fill className="absolute inset-0 origin-left bg-bone" style={{ transform: 'scaleX(0)' }} />
      </div>
    </div>
  )
}
