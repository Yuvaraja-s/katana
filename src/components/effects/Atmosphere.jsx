import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { mulberry32 } from '../fallback/ink'

const dustVertex = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aSeed;
  attribute float aScale;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float t = uTime * (0.03 + aSeed * 0.05);
    p.x += sin(t * 6.2831 + aSeed * 40.0) * 0.35;
    p.z += cos(t * 4.0 + aSeed * 12.0) * 0.25;
    // Drift up slowly, follow the scroll with depth parallax, wrap inside the volume.
    p.y = mod(position.y + uTime * 0.035 * (0.4 + aSeed) + uScroll * (0.5 + aScale * 0.8) + 4.0, 8.0) - 4.0;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * aScale * uPixelRatio / -mv.z;

    float flicker = 0.55 + 0.45 * sin(uTime * (1.2 + aSeed * 2.5) + aSeed * 30.0);
    vAlpha = flicker * smoothstep(10.0, 2.5, -mv.z);
  }
`

const dustFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * a * vAlpha * 0.6);
  }
`

const smokeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const smokeFragment = /* glsl */ `
  uniform float uTime;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vUv * vec2(uResolution.x / uResolution.y, 1.0) * 2.4;
    float t = uTime * 0.03;
    float warp = fbm(p + vec2(t, -t * 0.6));
    float n = fbm(p + warp * 1.6 + vec2(t * 0.7, t * 0.2));
    // Heavier along the ground, a thin layer under the top edge.
    float band = smoothstep(0.7, 0.0, vUv.y) * 0.9 + smoothstep(0.7, 1.0, vUv.y) * 0.25;
    float a = smoothstep(0.42, 0.95, n) * band;
    gl_FragColor = vec4(vec3(0.91, 0.89, 0.86), a * 0.11);
  }
`

function Dust({ count }) {
  const material = useRef(null)
  const dpr = useThree((state) => state.viewport.dpr)
  const geometry = useMemo(() => {
    const rand = mulberry32(1234)
    const positions = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    const scales = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 12
      positions[i * 3 + 1] = (rand() - 0.5) * 8
      positions[i * 3 + 2] = -4 + rand() * 7
      seeds[i] = rand()
      scales[i] = 0.4 + rand() ** 3 * 1.6
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    g.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    return g
  }, [count])
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPixelRatio: { value: 1 },
      uSize: { value: 26 },
      uColor: { value: new THREE.Color('#e8e4dc') },
    }),
    [],
  )

  useFrame((state) => {
    const u = material.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uScroll.value = window.scrollY * 0.0007
    u.uPixelRatio.value = dpr
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={dustVertex}
        fragmentShader={dustFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function Smoke() {
  const material = useRef(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uResolution: { value: new THREE.Vector2(1, 1) } }), [])

  useFrame((state) => {
    const u = material.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uResolution.value.set(state.size.width, state.size.height)
  })

  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        vertexShader={smokeVertex}
        fragmentShader={smokeFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  )
}

/** Smoke and dust over the whole film, on the GPU. Mounted after the intro, never with reduced motion. */
export default function Atmosphere() {
  const small = typeof window !== 'undefined' && window.innerWidth < 768
  return (
    <Canvas
      style={{ position: 'fixed', inset: 0, zIndex: 60, pointerEvents: 'none' }}
      dpr={small ? 0.75 : [0.75, 1]}
      gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
      camera={{ fov: 50, near: 0.1, far: 20, position: [0, 0, 5] }}
      events={undefined}
      aria-hidden="true"
    >
      <Smoke />
      <Dust count={small ? 160 : 420} />
    </Canvas>
  )
}
