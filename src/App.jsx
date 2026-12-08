import { Suspense, lazy, useEffect, useState } from 'react'
import { ScrollTrigger } from './lib/gsap'
import { initSmoothScroll } from './lib/scroll'
import { on } from './lib/stage'
import { hasWebGL, prefersReducedMotion, prefersSaveData } from './lib/motion'
import { SCENES } from './data/film'
import Preloader from './components/Preloader'
import Nav from './components/Nav'
import Lens from './components/effects/Lens'
import ErrorBoundary from './components/ErrorBoundary'
import Wanderer from './sections/Wanderer'
import Intertitle from './sections/Intertitle'
import Duel from './sections/Duel'
import Anatomy from './sections/Anatomy'
import Way from './sections/Way'
import Credits from './sections/Credits'

const Atmosphere = lazy(() => import('./components/effects/Atmosphere'))

/** Smoke and dust arrive after the opening reveal, and only when motion and WebGL are welcome. */
function AtmosphereGate() {
  const [enabled] = useState(() => !prefersReducedMotion() && !prefersSaveData() && hasWebGL())
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let timer
    const off = on('intro', () => {
      timer = setTimeout(() => setMounted(true), 1600)
    })
    return () => {
      off()
      clearTimeout(timer)
    }
  }, [enabled])

  if (!mounted) return null
  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <Atmosphere />
      </Suspense>
    </ErrorBoundary>
  )
}

export default function App() {
  useEffect(() => initSmoothScroll(), [])

  useEffect(() => {
    window.scrollTo(0, 0)
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
  }, [])

  return (
    <>
      <Preloader scene={SCENES.wanderer} />
      <Nav />
      <main>
        <Wanderer />
        <Intertitle />
        <Duel />
        <Anatomy />
        <Way />
      </main>
      <Credits />
      <AtmosphereGate />
      <Lens />
    </>
  )
}
