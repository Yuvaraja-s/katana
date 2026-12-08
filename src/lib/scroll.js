import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'
import { prefersReducedMotion } from './motion'

let lenis = null
let locks = 0

/**
 * Starts Lenis and drives it from GSAP's ticker so ScrollTrigger and the
 * smooth scroll share one clock. With reduced motion the page keeps native scroll.
 */
export function initSmoothScroll() {
  if (typeof window === 'undefined') return () => {}
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  if (prefersReducedMotion()) return () => {}

  const instance = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true })
  lenis = instance
  instance.on('scroll', ScrollTrigger.update)
  const raf = (time) => instance.raf(time * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  if (locks > 0) instance.stop()

  return () => {
    gsap.ticker.remove(raf)
    instance.destroy()
    if (lenis === instance) lenis = null
  }
}

export const getLenis = () => lenis

/** Stops scrolling until the returned release function is called. Locks nest. */
export function lockScroll() {
  locks += 1
  lenis?.stop()
  document.documentElement.classList.add('is-locked')
  let released = false
  return () => {
    if (released) return
    released = true
    locks = Math.max(0, locks - 1)
    if (locks === 0) {
      lenis?.start()
      document.documentElement.classList.remove('is-locked')
    }
  }
}

function scrollToY(y, duration) {
  if (lenis) {
    lenis.scrollTo(y, { duration, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2) })
  } else {
    window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

/**
 * Scrolls to a section. Pinned scenes are reached through their ScrollTrigger
 * (id = section id) and can ask to land part-way in with data-landing="0.1".
 */
export function scrollToSection(id) {
  const el = document.getElementById(id)
  const trigger = ScrollTrigger.getById(id)
  let y
  if (trigger) {
    const landing = Number(el?.dataset.landing) || 0
    y = trigger.start + (trigger.end - trigger.start) * landing
  } else if (el) {
    y = el.getBoundingClientRect().top + window.scrollY
  } else {
    return
  }
  const distance = Math.abs(y - window.scrollY)
  scrollToY(Math.max(0, y), Math.min(3.4, 1.2 + distance / 4000))
}

export function scrollToTop(duration = 4.5) {
  scrollToY(0, duration)
}
