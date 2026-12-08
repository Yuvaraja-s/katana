import { useMemo, useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import Figure from './Figure'
import { DUEL } from './choreography'
import { grassPath, ridgePath, shimmerPath } from './ink'

// Arm and sword angles (degrees) for each stance, from the figure's right shoulder.
const CHUDAN = { arm: -50, sword: -60 } // blade level with the opponent's eyes
const JODAN = { arm: -162, sword: -63 } // raised overhead
const ZANSHIN = { arm: -60, sword: 15 } // follow-through, point low

/**
 * Stand-in for shot two: two swordsmen close the distance on a riverbank under
 * a red moon, one raises to jōdan, they cross in a single cut, and one falls.
 */
export default function InkDuel({ ctrl }) {
  const root = useRef(null)
  const shapes = useMemo(
    () => ({
      hills: ridgePath({ seed: 7, base: 700, amp: 46, step: 90 }),
      shimmer: shimmerPath({ seed: 3, count: 34, cx: 960, top: 714, rows: 16, spacing: 7, spread: 320 }),
      grass: grassPath({ seed: 14, count: 120, baseY: 1050, height: 90, lean: 12 }),
      tufts: grassPath({ seed: 21, count: 40, baseY: 870, height: 36, from: 200, to: 1720, lean: 8 }),
    }),
    [],
  )

  useGSAP(
    () => {
      const part = (name) => root.current.querySelector(`[data-part="${name}"]`)
      const figure = (id) => ({
        root: part(`${id}-root`),
        body: part(`${id}-body`),
        arm: part(`${id}-arm`),
        sword: part(`${id}-sword`),
        glint: part(`${id}-glint`),
      })
      const L = figure('l')
      const R = figure('r')
      const el = { moon: part('moon'), shimmer: part('shimmer'), grass: part('grass'), mist: part('mist') }

      const state = {
        lx: DUEL.left[0],
        rx: DUEL.right[0],
        la: CHUDAN.arm,
        ls: CHUDAN.sword,
        ra: CHUDAN.arm,
        rs: CHUDAN.sword,
        fall: 0,
        drop: 0,
        glint: 0,
        moonY: 0,
        shimmer: 0,
        mist: 0,
        sway: -1.5,
      }
      const y = DUEL.feetY

      const draw = () => {
        L.root.setAttribute('transform', `translate(${state.lx} ${y})`)
        L.arm.setAttribute('transform', `rotate(${state.la})`)
        L.sword.setAttribute('transform', `rotate(${state.ls})`)
        L.glint.setAttribute('opacity', state.glint)
        R.root.setAttribute('transform', `translate(${state.rx} ${y + state.drop}) scale(-1 1)`)
        R.body.setAttribute('transform', `rotate(${state.fall})`)
        R.arm.setAttribute('transform', `rotate(${state.ra})`)
        R.sword.setAttribute('transform', `rotate(${state.rs})`)
        R.glint.setAttribute('opacity', state.glint * 0.6)
        el.moon.setAttribute('transform', `translate(0 ${state.moonY})`)
        el.shimmer.setAttribute('transform', `translate(${state.shimmer} 0)`)
        el.mist.setAttribute('transform', `translate(${state.mist} 0)`)
        el.grass.setAttribute('transform', `translate(0 1080) skewX(${state.sway}) translate(0 -1080)`)
      }

      const [crossIn, crossOut] = DUEL.cross
      const [fallIn, fallOut] = DUEL.fall
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: draw })
      tl.to(state, { lx: DUEL.left[1], rx: DUEL.right[1], duration: DUEL.approachEnd }, 0)
        .to(state, { moonY: 34, mist: -260, duration: 1 }, 0)
        .to(state, { shimmer: 14, duration: 0.05, repeat: 19, yoyo: true, ease: 'sine.inOut' }, 0)
        .to(state, { sway: 1.5, duration: 0.1, repeat: 5, yoyo: true, ease: 'sine.inOut' }, 0)
        // the wind picks up before the cut
        .to(state, { sway: 6, duration: 0.04, ease: 'power2.out' }, 0.6)
        .to(state, { sway: -1, duration: 0.3, ease: 'sine.inOut' }, 0.66)
        .to(state, { la: JODAN.arm, ls: JODAN.sword, duration: DUEL.raise[1] - DUEL.raise[0], ease: 'sine.inOut' }, DUEL.raise[0])
        .to(
          state,
          {
            lx: DUEL.after.left,
            rx: DUEL.after.right,
            la: ZANSHIN.arm,
            ls: ZANSHIN.sword,
            ra: ZANSHIN.arm - 10,
            rs: ZANSHIN.sword + 5,
            duration: crossOut - crossIn,
            ease: 'power4.out',
          },
          crossIn,
        )
        .to(state, { glint: 1, duration: 0.008 }, crossIn)
        .to(state, { glint: 0, duration: 0.05 }, crossIn + 0.02)
        .to(state, { fall: 84, drop: 6, duration: fallOut - fallIn, ease: 'power2.in' }, fallIn)

      draw()
      return ctrl.subscribe((c) => tl.progress(c.t))
    },
    { scope: root },
  )

  return (
    <svg
      ref={root}
      viewBox="0 0 1920 1080"
      preserveAspectRatio="none"
      className="block size-full"
      role="img"
      aria-label={ctrl.scene.description}
    >
      <defs>
        <linearGradient id="d-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.42" stopColor="#090304" />
          <stop offset="0.64" stopColor="#1f0b0d" />
          <stop offset="0.66" stopColor="#0c0505" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <radialGradient id="d-moon" cx="0.42" cy="0.38" r="0.75">
          <stop offset="0" stopColor="#c4494f" />
          <stop offset="0.65" stopColor="#9d2933" />
          <stop offset="1" stopColor="#651820" />
        </radialGradient>
        <radialGradient id="d-glow">
          <stop offset="0" stopColor="#9d2933" stopOpacity="0.5" />
          <stop offset="0.35" stopColor="#9d2933" stopOpacity="0.13" />
          <stop offset="1" stopColor="#9d2933" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="d-river" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0405" />
          <stop offset="1" stopColor="#020101" />
        </linearGradient>
        <radialGradient id="d-reflect">
          <stop offset="0" stopColor="#b8434a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#b8434a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="d-mist">
          <stop offset="0" stopColor="#e8e4dc" stopOpacity="0.07" />
          <stop offset="1" stopColor="#e8e4dc" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1920" height="1080" fill="url(#d-sky)" />
      <g data-part="moon">
        <circle cx="960" cy="420" r="580" fill="url(#d-glow)" />
        <circle cx="960" cy="420" r="210" fill="url(#d-moon)" />
      </g>
      <g fill="#000">
        <ellipse cx="820" cy="350" rx="420" ry="6" opacity="0.85" />
        <ellipse cx="1160" cy="468" rx="380" ry="9" opacity="0.8" />
        <ellipse cx="760" cy="560" rx="300" ry="5" opacity="0.6" />
      </g>
      <path d={shapes.hills} fill="#060203" />
      <rect y="702" width="1920" height="160" fill="url(#d-river)" />
      <ellipse cx="960" cy="770" rx="200" ry="80" fill="url(#d-reflect)" />
      <path
        data-part="shimmer"
        d={shapes.shimmer}
        stroke="#c0545a"
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M-100 1100 L-100 858 Q 420 846 960 856 Q 1500 866 2020 850 L2020 1100 Z" fill="#000" />
      <path d={shapes.tufts} fill="#000" />
      <ellipse data-part="mist" cx="1100" cy="880" rx="900" ry="60" fill="url(#d-mist)" />

      <g data-part="l-root">
        <Figure id="l" topknot drawn sheathed={false} />
      </g>
      <g data-part="r-root">
        <Figure id="r" topknot drawn sheathed={false} />
      </g>

      <g data-part="grass" fill="#000">
        <path d={shapes.grass} />
      </g>
    </svg>
  )
}
