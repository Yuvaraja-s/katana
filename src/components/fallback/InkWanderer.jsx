import { useMemo, useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import Figure from './Figure'
import { WANDERER } from './choreography'
import { grassPath, ridgePath } from './ink'

/**
 * Stand-in for shot one: a rōnin on a ridge under a full moon, drawn in ink
 * layers. The camera pushes in, the moon rises, and as the shot ends his hand
 * goes to the hilt and the moon turns red.
 */
export default function InkWanderer({ ctrl }) {
  const root = useRef(null)
  const shapes = useMemo(
    () => ({
      far: ridgePath({ seed: 11, base: 640, amp: 190, step: 80 }),
      mid: ridgePath({ seed: 23, base: 760, amp: 90, step: 60 }),
      grass: grassPath({ seed: 5, count: 150, baseY: 1050, height: 120 }),
      grassNear: grassPath({ seed: 9, count: 60, baseY: 1090, height: 210, lean: 30 }),
    }),
    [],
  )

  useGSAP(
    () => {
      const part = (name) => root.current.querySelector(`[data-part="${name}"]`)
      const el = {
        camera: part('camera'),
        sky: part('sky'),
        moon: part('moon'),
        blood: part('moon-blood'),
        bloodGlow: part('moon-blood-glow'),
        haze: part('haze'),
        clouds: part('clouds'),
        mistA: part('mist-a'),
        mistB: part('mist-b'),
        grass: part('grass'),
        arm: part('r-arm'),
      }
      const [ox, oy] = WANDERER.origin
      const state = { zoom: 1, sky: 1, moonY: 40, cloudX: -160, mistA: 0, mistB: 0, sway: -2.5, arm: 4, blood: 0 }
      const around = (s) => `translate(${ox} ${oy}) scale(${s}) translate(${-ox} ${-oy})`

      const draw = () => {
        el.camera.setAttribute('transform', around(state.zoom))
        el.sky.setAttribute('transform', around(state.sky))
        el.moon.setAttribute('transform', `translate(0 ${state.moonY})`)
        el.blood.setAttribute('opacity', state.blood)
        el.bloodGlow.setAttribute('opacity', state.blood)
        el.haze.setAttribute('opacity', state.blood)
        el.clouds.setAttribute('transform', `translate(${state.cloudX} 0)`)
        el.mistA.setAttribute('transform', `translate(${state.mistA} 0)`)
        el.mistB.setAttribute('transform', `translate(${state.mistB} 0)`)
        el.grass.setAttribute('transform', `translate(0 1080) skewX(${state.sway}) translate(0 -1080)`)
        el.arm.setAttribute('transform', `rotate(${state.arm})`)
      }

      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: draw })
      tl.to(
        state,
        {
          zoom: WANDERER.zoom[1],
          sky: WANDERER.skyZoom[1],
          moonY: WANDERER.moon.rise[1],
          cloudX: 220,
          mistA: 260,
          mistB: -340,
          duration: 1,
        },
        0,
      )
        .to(state, { sway: 2.5, duration: 1 / 16, repeat: 15, yoyo: true, ease: 'sine.inOut' }, 0)
        .to(state, { arm: -14, duration: 0.1, ease: 'power2.inOut' }, 0.78)
        .to(state, { blood: 1, duration: 0.2, ease: 'power1.in' }, 0.8)

      draw()
      return ctrl.subscribe((c) => tl.progress(c.t))
    },
    { scope: root },
  )

  const { cx, cy, r } = WANDERER.moon
  const [fx, fy] = WANDERER.figure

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
        <linearGradient id="w-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.5" stopColor="#0a0a0b" />
          <stop offset="0.72" stopColor="#141416" />
          <stop offset="1" stopColor="#060606" />
        </linearGradient>
        <radialGradient id="w-glow">
          <stop offset="0" stopColor="#e8e4dc" stopOpacity="0.32" />
          <stop offset="0.35" stopColor="#e8e4dc" stopOpacity="0.08" />
          <stop offset="1" stopColor="#e8e4dc" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="w-blood-glow">
          <stop offset="0" stopColor="#9d2933" stopOpacity="0.42" />
          <stop offset="0.4" stopColor="#9d2933" stopOpacity="0.1" />
          <stop offset="1" stopColor="#9d2933" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="w-moon" cx="0.42" cy="0.38" r="0.75">
          <stop offset="0" stopColor="#f3efe8" />
          <stop offset="0.7" stopColor="#dcd6cc" />
          <stop offset="1" stopColor="#b9b2a6" />
        </radialGradient>
        <radialGradient id="w-blood" cx="0.42" cy="0.38" r="0.75">
          <stop offset="0" stopColor="#a8363d" />
          <stop offset="0.7" stopColor="#86222b" />
          <stop offset="1" stopColor="#541419" />
        </radialGradient>
        <linearGradient id="w-fog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8e4dc" stopOpacity="0" />
          <stop offset="0.5" stopColor="#e8e4dc" stopOpacity="0.075" />
          <stop offset="1" stopColor="#e8e4dc" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="w-mist">
          <stop offset="0" stopColor="#e8e4dc" stopOpacity="0.11" />
          <stop offset="1" stopColor="#e8e4dc" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="w-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.3" stopColor="#4a1418" stopOpacity="0" />
          <stop offset="0.75" stopColor="#4a1418" stopOpacity="0.45" />
          <stop offset="1" stopColor="#4a1418" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="1920" height="1080" fill="url(#w-sky)" />

      <g data-part="sky">
        <g data-part="moon">
          <circle cx={cx} cy={cy} r={r * 2.4} fill="url(#w-glow)" />
          <circle data-part="moon-blood-glow" cx={cx} cy={cy} r={r * 2.6} fill="url(#w-blood-glow)" opacity="0" />
          <circle cx={cx} cy={cy} r={r} fill="url(#w-moon)" />
          <circle data-part="moon-blood" cx={cx} cy={cy} r={r} fill="url(#w-blood)" opacity="0" />
        </g>
        <g data-part="clouds" fill="#000">
          <ellipse cx="760" cy="402" rx="430" ry="7" opacity="0.8" />
          <ellipse cx="1180" cy="438" rx="360" ry="5" opacity="0.7" />
          <ellipse cx="900" cy="530" rx="520" ry="10" opacity="0.85" />
          <ellipse cx="1400" cy="585" rx="300" ry="6" opacity="0.6" />
          <ellipse cx="600" cy="610" rx="380" ry="8" opacity="0.75" />
        </g>
      </g>

      <rect data-part="haze" width="1920" height="1080" fill="url(#w-haze)" opacity="0" />

      <g data-part="camera">
        <path d={shapes.far} fill="#111113" />
        <rect x="-300" y="600" width="2520" height="240" fill="url(#w-fog)" />
        <path d={shapes.mid} fill="#09090a" />
        <ellipse data-part="mist-a" cx="620" cy="770" rx="760" ry="70" fill="url(#w-mist)" />
        <path d="M-300 1100 L-300 930 Q 480 905 1010 850 Q 1520 862 2220 950 L2220 1100 Z" fill="#000" />
        <g transform={`translate(${fx} ${fy})`}>
          <Figure id="r" hat sheathed />
        </g>
        <g data-part="grass" fill="#000">
          <path d={shapes.grass} />
          <path d={shapes.grassNear} />
        </g>
        <ellipse data-part="mist-b" cx="1300" cy="980" rx="900" ry="90" fill="url(#w-mist)" />
      </g>
    </svg>
  )
}
