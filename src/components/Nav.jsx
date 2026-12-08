import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { lockScroll, scrollToSection, scrollToTop } from '../lib/scroll'
import { on } from '../lib/stage'
import { prefersReducedMotion } from '../lib/motion'
import { NAV } from '../data/film'

export default function Nav() {
  const root = useRef(null)
  const menuButton = useRef(null)
  const [open, setOpen] = useState(false)

  useGSAP(
    (_, contextSafe) => {
      const bar = root.current.querySelector('[data-bar]')
      gsap.set(bar, { autoAlpha: 0, y: -10 })
      const reveal = contextSafe(() =>
        gsap.to(bar, {
          autoAlpha: 1,
          y: 0,
          duration: prefersReducedMotion() ? 0.01 : 1.2,
          delay: prefersReducedMotion() ? 0 : 1.1,
          ease: 'power3.out',
        }),
      )

      // Mark the link of the section in view. Runs after the scenes' pins are
      // measured (refreshPriority -1), since those pins move every section below.
      NAV.forEach(({ id }) => {
        const section = document.getElementById(id)
        if (!section) return
        ScrollTrigger.create({
          trigger: section,
          start: 'top 55%',
          end: 'bottom 55%',
          refreshPriority: -1,
          onToggle: (self) =>
            root.current
              ?.querySelectorAll(`[data-target="${id}"]`)
              .forEach((link) => link.toggleAttribute('data-active', self.isActive)),
        })
      })

      return on('intro', reveal)
    },
    { scope: root },
  )

  useEffect(() => {
    if (!open) return
    const release = lockScroll()
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    root.current?.querySelector('[data-menu] a')?.focus()
    const button = menuButton.current
    return () => {
      release()
      window.removeEventListener('keydown', onKey)
      button?.focus()
    }
  }, [open])

  const go = (event, id) => {
    event.preventDefault()
    setOpen(false)
    if (id === 'wanderer') scrollToTop(2.4)
    else requestAnimationFrame(() => scrollToSection(id))
  }

  return (
    <header ref={root} className="fixed inset-x-0 top-0 z-[70]">
      {open && (
        <div
          id="scene-menu"
          data-menu
          className="fixed inset-0 flex flex-col justify-center gap-2 bg-black px-(--gutter) md:hidden"
        >
          <nav aria-label="Scenes">
            <ul className="flex flex-col gap-4">
              {NAV.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(event) => go(event, item.id)}
                    className="flex items-baseline gap-4 font-mincho text-5xl leading-tight"
                  >
                    <span className="text-xl text-enji">{item.kanji}</span>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}

      <div data-bar className="relative flex items-center justify-between px-(--gutter) pt-6 pb-4">
        {/* Keeps text that scrolls under the bar from colliding with the links. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-black/90 via-black/55 to-transparent"
        />
        <a
          href="#wanderer"
          onClick={(event) => go(event, 'wanderer')}
          className="group flex items-center gap-3"
          aria-label="Katana, back to the first shot"
        >
          <span className="seal transition-transform duration-700 ease-(--ease-blade) group-hover:rotate-[-8deg]">
            刀
          </span>
          <span className="font-mincho text-[1.0625rem] tracking-[0.04em]">Katana</span>
        </a>

        <nav aria-label="Scenes" className="hidden md:block">
          <ul className="flex items-center gap-9">
            {NAV.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  data-target={item.id}
                  onClick={(event) => go(event, item.id)}
                  className="nav-link ui"
                >
                  <span className="nav-link__kanji" aria-hidden="true">
                    {item.kanji}
                  </span>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <button
          ref={menuButton}
          type="button"
          className="ui py-2 md:hidden"
          aria-expanded={open}
          aria-controls="scene-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Close' : 'Scenes'}
        </button>
      </div>
    </header>
  )
}
