import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import Katana from './Katana'
import { toWorld } from './geometry'
import { PART_ANCHORS } from './anchors'
import { progressIn, smoothstep } from '../../lib/motion'
import { revealAt } from '../../lib/tracks'

const FOV = 24
const HALF_LENGTH = 0.92

/**
 * Camera blocking along the scroll (p). Positions are in the sword's own frame
 * (x along the blade); on portrait screens the sword stands upright and the
 * shots are turned with it. `ease` describes the move into that keyframe.
 */
function shotsFor(aspect) {
  const portrait = aspect < 0.9
  const tanV = Math.tan((FOV * Math.PI) / 360)
  const along = portrait ? tanV : tanV * aspect
  const wide = (HALF_LENGTH * 1.1) / along
  const close = (portrait ? 0.34 : 0.4) / along
  // While the heading is on screen the sword keeps out of its way: low in the
  // frame on landscape, standing at the right edge on portrait. (In the sword's
  // frame y runs across it, which portrait turns into screen x.)
  const across = (z) => tanV * (portrait ? aspect : 1) * z
  const start = wide * 1.25
  const lowAt = (z) => (portrait ? 0.86 : 0.36) * across(z)
  // The closing wide shot leaves room for the specs: below the sword on
  // landscape; on portrait the sword pulls back and rises above them.
  const end = portrait ? wide * 1.5 : wide
  const settle = portrait ? 0 : 0.14 * tanV * wide
  const rise = portrait ? -0.16 * tanV * end : 0
  return [
    { p: 0, ease: 'inOut', x: 0.08, y: lowAt(start) + 0.06, z: start, tx: 0, ty: lowAt(start), ry: -0.45, rx: 0.32 },
    { p: 0.3, ease: 'inOut', x: 0, y: lowAt(wide), z: wide, tx: 0, ty: lowAt(wide), ry: -0.08, rx: 0.12 },
    { p: 0.37, ease: 'inOut', x: -0.66, y: 0.02, z: close, tx: -0.66, ty: 0, ry: -0.2, rx: 0.2 },
    { p: 0.8, ease: 'linear', x: 0.8, y: 0.012, z: close, tx: 0.8, ty: 0, ry: 0.22, rx: -0.06 },
    { p: 0.9, ease: 'inOut', x: rise, y: settle, z: end, tx: rise, ty: settle, ry: 0.03, rx: 0.08 },
    { p: 1, ease: 'inOut', x: rise, y: settle, z: end, tx: rise, ty: settle, ry: 0.03, rx: 0.08 },
  ]
}

const KEYS = ['x', 'y', 'z', 'tx', 'ty', 'ry', 'rx']

function sampleShot(shots, p, out) {
  let b = shots.length - 1
  for (let i = 1; i < shots.length; i++) {
    if (p <= shots[i].p) {
      b = i
      break
    }
  }
  const from = shots[b - 1]
  const to = shots[b]
  let k = progressIn(p, from.p, to.p)
  if (to.ease === 'inOut') k = smoothstep(k)
  for (const key of KEYS) out[key] = from[key] + (to[key] - from[key]) * k
  return out
}

function Studio() {
  return (
    <>
      <ambientLight intensity={0.12} />
      <directionalLight position={[2, 3, 4]} intensity={1.1} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4} position={[0, 3, 2]} rotation-x={Math.PI / 2} scale={[10, 1.2, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[-4, 1, 3]} rotation-y={Math.PI / 3} scale={[3, 6, 1]} />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#9d2933"
          position={[4, -0.5, -2]}
          rotation-y={-Math.PI / 2}
          scale={[4, 4, 1]}
        />
        <Lightformer form="rect" intensity={0.8} position={[0, -3, 1]} rotation-x={-Math.PI / 2} scale={[10, 0.5, 1]} />
        {/* Narrow strips behind the camera: the flats of the blade sweep through them as it turns. */}
        <Lightformer form="rect" intensity={1.4} position={[-1.6, 0, 6]} rotation-y={Math.PI} scale={[0.5, 10, 1]} />
        <Lightformer form="rect" intensity={0.7} position={[2.4, 0.4, 6]} rotation-y={Math.PI} scale={[0.3, 10, 1]} />
      </Environment>
    </>
  )
}

function Rig({ clock, layerRef, parts }) {
  const base = useRef(null)
  const tilt = useRef(null)
  const katana = useRef(null)
  const invalidate = useThree((state) => state.invalidate)
  // Per-frame working state, kept in a ref so the frame loop can update it freely.
  const scratch = useRef(null)
  const anchors = useMemo(
    () =>
      parts.map((part) => ({
        id: part.id,
        at: part.at,
        local: new THREE.Vector3(...toWorld(...PART_ANCHORS[part.id])),
      })),
    [parts],
  )

  // Render on demand: only when the scroll moves the camera.
  useEffect(() => clock.subscribe(() => invalidate()), [clock, invalidate])

  // The frame drawn at mount can be lost while the canvas is measured and the
  // shaders and environment compile; keep drawing for the first half second so
  // a visitor who lands here without scrolling still sees the sword.
  useEffect(() => {
    let frames = 0
    let id = 0
    const warm = () => {
      invalidate()
      if (++frames < 30) id = requestAnimationFrame(warm)
    }
    warm()
    return () => cancelAnimationFrame(id)
  }, [invalidate])

  useFrame(({ camera, size }) => {
    scratch.current ??= { v: new THREE.Vector3(), shot: {}, aspect: 0, shots: null }
    const work = scratch.current
    const aspect = size.width / size.height
    if (aspect !== work.aspect) {
      work.aspect = aspect
      work.shots = shotsFor(aspect)
    }
    const portrait = aspect < 0.9
    const p = clock.p
    const s = sampleShot(work.shots, p, work.shot)

    if (portrait) {
      camera.position.set(-s.y, s.x, s.z)
      camera.lookAt(-s.ty, s.tx, 0)
    } else {
      camera.position.set(s.x, s.y, s.z)
      camera.lookAt(s.tx, s.ty, 0)
    }
    camera.updateMatrixWorld()

    base.current.rotation.z = portrait ? Math.PI / 2 : 0
    tilt.current.rotation.set(s.rx, s.ry, 0, 'YXZ')
    base.current.updateMatrixWorld(true)

    katana.current?.setReveal({
      wire: progressIn(p, 0.03, 0.3),
      wireOpacity: 0.85 * (1 - 0.88 * progressIn(p, 0.26, 0.4)) + 0.08 * progressIn(p, 0.86, 0.94),
      solid: progressIn(p, 0.22, 0.4),
    })

    const { v } = work
    const entries = anchors.map(({ id, at, local }) => {
      const r = revealAt(p, at)
      if (r <= 0) return { id, r: 0 }
      v.copy(local).applyMatrix4(tilt.current.matrixWorld).project(camera)
      const x = ((v.x + 1) / 2) * size.width
      const y = ((1 - v.y) / 2) * size.height
      if (v.z > 1 || x < 0 || x > size.width || y < 0 || y > size.height) return { id, r: 0 }
      return { id, r, a: [x, y] }
    })
    layerRef.current?.update(entries, size.width, size.height)
  })

  return (
    <group ref={base}>
      <group ref={tilt}>
        <Katana ref={katana} />
      </group>
    </group>
  )
}

/** The blade section's 3D stage. Loaded lazily, rendered only when the scroll moves. */
export default function KatanaCanvas({ clock, layerRef, parts }) {
  return (
    <Canvas
      style={{ position: 'absolute', inset: 0 }}
      frameloop="demand"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.01, far: 40, position: [0, 0, 5] }}
      aria-hidden="true"
    >
      <Studio />
      <Rig clock={clock} layerRef={layerRef} parts={parts} />
    </Canvas>
  )
}
