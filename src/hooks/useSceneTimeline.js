import { gsap, useGSAP } from '../lib/gsap'
import { prefersReducedMotion } from '../lib/motion'

/**
 * Pins `pinRef` for `length` viewport heights and scrubs one master timeline
 * (duration 1) with it. Progress goes to the scene controller; `build` adds the
 * scene's own tweens at timeline positions 0..1, so text, transitions and video
 * all stay in step with the same scroll position.
 */
export function useSceneTimeline(scopeRef, pinRef, ctrl, { id, length, scrub = 0.9, build }) {
  useGSAP(
    () => {
      const reduced = prefersReducedMotion()
      const proxy = { p: 0 }
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          id,
          trigger: pinRef.current,
          pin: true,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * length)}`,
          scrub: reduced ? true : scrub,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      })
      tl.to(proxy, { p: 1, duration: 1, onUpdate: () => ctrl.setProgress(proxy.p) }, 0)
      build?.(tl, { reduced, q: gsap.utils.selector(scopeRef) })
    },
    { scope: scopeRef },
  )
}
