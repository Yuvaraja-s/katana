import * as THREE from 'three'
import { CENTER, PARTS_X, SHINOGI, bladePoint, halfThickness } from '../../lib/blade'

// Drawing units → world units (metres-ish). The sword spans about ±0.92.
export const K = 0.001
export const toWorld = (x, y, z = 0) => [(x - CENTER[0]) * K, -(y - CENTER[1]) * K, z * K]
const wx = (x) => (x - CENTER[0]) * K

// Cross-section of the blade, walked around once: ridge of the back, back edge,
// ridge line, cutting edge, then the same on the far side.
const RING = [0, 0.04, SHINOGI, 1, SHINOGI, 0.04]
const SIDE = [0, 1, 1, 0, -1, -1]

/**
 * The blade as six facet strips. Each strip has its own vertices, so normals
 * are smooth along the length but the ridge line and edge stay crisp.
 * uv: u runs along the blade, v across it (0 back, 1 edge), for the hamon texture.
 */
export function createBladeGeometry(samples = 220) {
  const positions = []
  const uvs = []
  const indices = []

  for (let j = 0; j < RING.length; j++) {
    const pair = [j, (j + 1) % RING.length]
    const base = positions.length / 3
    for (let i = 0; i <= samples; i++) {
      const s = i / samples
      for (const k of pair) {
        const frac = RING[k]
        const [x, y] = bladePoint(s, frac)
        positions.push(...toWorld(x, y, SIDE[k] * halfThickness(s, frac)))
        uvs.push(s, frac)
      }
    }
    for (let i = 0; i < samples; i++) {
      const a = base + i * 2
      indices.push(a, a + 1, a + 3, a, a + 3, a + 2)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const alongX = (geometry) => geometry.rotateZ(-Math.PI / 2)

/** Handle, guard, collar and the small parts, positioned in world units. */
export function createFittings() {
  const [t0, t1] = PARTS_X.tsuka
  const tsuka = alongX(new THREE.CylinderGeometry(0.0168, 0.0176, (t1 - t0) * K, 48, 1))
    .scale(1, 1, 0.7)
    .translate(wx((t0 + t1) / 2), 0, 0)

  const [k0, k1] = PARTS_X.kashira
  const kashiraBody = alongX(new THREE.CylinderGeometry(0.0184, 0.0186, (k1 - k0) * K, 48, 1))
    .scale(1, 1, 0.7)
    .translate(wx((k0 + k1) / 2), 0, 0)
  const kashiraCap = new THREE.SphereGeometry(0.0184, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2)
    .rotateZ(Math.PI / 2)
    .scale(0.42, 1, 0.7)
    .translate(wx(k0), 0, 0)

  const [f0, f1] = PARTS_X.fuchi
  const fuchi = alongX(new THREE.CylinderGeometry(0.0192, 0.0186, (f1 - f0) * K, 48, 1))
    .scale(1, 1, 0.72)
    .translate(wx((f0 + f1) / 2), 0, 0)

  const seppa = [PARTS_X.seppaBack, PARTS_X.seppaFront].map(([a, b]) =>
    alongX(new THREE.CylinderGeometry(0.0218, 0.0218, (b - a) * K, 48, 1))
      .scale(1, 1, 0.74)
      .translate(wx((a + b) / 2), 0, 0),
  )

  const [g0, g1] = PARTS_X.tsuba
  const tsuba = alongX(new THREE.CylinderGeometry(0.074, 0.074, (g1 - g0) * K, 96, 1))
    .scale(1, 1, 0.86)
    .translate(wx((g0 + g1) / 2), 0, 0)
  const tsubaRim = new THREE.TorusGeometry(0.0735, 0.0022, 8, 96)
    .rotateY(Math.PI / 2)
    .scale(1, 1, 0.86)
    .translate(wx((g0 + g1) / 2), 0, 0)

  const [h0, h1] = PARTS_X.habaki
  const habaki = new THREE.BoxGeometry((h1 - h0) * K, 0.045, 0.0185, 4, 1, 1).translate(wx((h0 + h1) / 2), 0, 0)
  // Taper the collar toward the blade.
  const pos = habaki.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getX(i) - wx(h0)) / ((h1 - h0) * K)
    pos.setY(i, pos.getY(i) * (1 - 0.14 * t))
    pos.setZ(i, pos.getZ(i) * (1 - 0.3 * t))
  }
  habaki.computeVertexNormals()

  const mekugi = new THREE.CylinderGeometry(0.0042, 0.0042, 0.028, 20).rotateX(Math.PI / 2).translate(wx(470), 0, 0)

  return { tsuka, kashira: [kashiraBody, kashiraCap], fuchi, seppa, tsuba: [tsuba, tsubaRim], habaki, mekugi }
}

/**
 * A technical line drawing of the whole sword: blade facets, section rings and
 * the fittings' hard edges. Segments are sorted from pommel to point, so
 * growing the draw range sweeps the drawing along the sword.
 */
export function createWireGeometry(fittings, samples = 200) {
  const segments = []
  const push = (a, b) => segments.push([a, b])

  for (let k = 0; k < RING.length; k++) {
    let prev = null
    for (let i = 0; i <= samples; i++) {
      const s = i / samples
      const [x, y] = bladePoint(s, RING[k])
      const p = toWorld(x, y, SIDE[k] * halfThickness(s, RING[k]) * 1.02)
      if (prev) push(prev, p)
      prev = p
    }
  }
  for (let i = 0; i <= samples; i += 10) {
    const s = i / samples
    const ring = RING.map((frac, k) => {
      const [x, y] = bladePoint(s, frac)
      return toWorld(x, y, SIDE[k] * halfThickness(s, frac) * 1.02)
    })
    ring.forEach((p, k) => push(p, ring[(k + 1) % ring.length]))
  }

  // The handle is smooth, so its edges alone would be two end circles: draw it
  // as lengthwise lines and section rings, in short pieces so the sweep grows them.
  const [t0, t1] = PARTS_X.tsuka
  const handle = (x, a) => [wx(x), Math.cos(a) * 0.0174, Math.sin(a) * 0.0174 * 0.7]
  const LINES = 10
  const STEPS = 28
  for (let l = 0; l < LINES; l++) {
    const a = (l / LINES) * Math.PI * 2
    for (let i = 0; i < STEPS; i++) {
      push(handle(t0 + ((t1 - t0) * i) / STEPS, a), handle(t0 + ((t1 - t0) * (i + 1)) / STEPS, a))
    }
  }
  for (let r = 1; r < 7; r++) {
    const x = t0 + ((t1 - t0) * r) / 7
    for (let k = 0; k < 32; k++) {
      push(handle(x, (k / 32) * Math.PI * 2), handle(x, ((k + 1) / 32) * Math.PI * 2))
    }
  }

  const fittingGeometries = [
    fittings.tsuka,
    ...fittings.kashira,
    fittings.fuchi,
    ...fittings.seppa,
    fittings.tsuba[0],
    fittings.habaki,
  ]
  for (const geometry of fittingGeometries) {
    const edges = new THREE.EdgesGeometry(geometry, 28)
    const p = edges.attributes.position
    for (let i = 0; i < p.count; i += 2) {
      push([p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)])
    }
    edges.dispose()
  }

  segments.sort((a, b) => a[0][0] + a[1][0] - (b[0][0] + b[1][0]))
  const array = new Float32Array(segments.length * 6)
  segments.forEach(([a, b], i) => array.set([...a, ...b], i * 6))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(array, 3))
  return geometry
}
