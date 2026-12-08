import * as THREE from 'three'
import { SHINOGI, hamonAt } from '../../lib/blade'
import { mulberry32 } from '../fallback/ink'

const makeCanvas = (w, h) => {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return [canvas, canvas.getContext('2d')]
}

/**
 * Colour and roughness maps for the blade, in its uv space (u along the length,
 * v from back to edge). The hardened edge below the hamon is frosted and pale;
 * the body above it is mirror-polished with a faint wood-grain hada.
 */
export function createBladeTextures() {
  const W = 2048
  const H = 256
  const [colorCanvas, color] = makeCanvas(W, H)
  const [roughCanvas, rough] = makeCanvas(W, H)
  const rand = mulberry32(42)

  for (let x = 0; x < W; x++) {
    const s = x / (W - 1)
    const hamon = hamonAt(s) * H
    const shinogi = SHINOGI * H

    // Back strip (shinogi-ji): darkest, the most mirror-like.
    color.fillStyle = '#8f969c'
    color.fillRect(x, 0, 1, shinogi)
    rough.fillStyle = 'rgb(28,28,28)'
    rough.fillRect(x, 0, 1, shinogi)

    // Body (ji) fading through a soft nioi glow into the frosted edge (ha).
    const body = color.createLinearGradient(0, shinogi, 0, H)
    const t = (hamon - shinogi) / (H - shinogi)
    body.addColorStop(0, '#a3aab0')
    body.addColorStop(Math.max(0, t - 0.06), '#a8afb5')
    body.addColorStop(t, '#dfe3e6')
    body.addColorStop(Math.min(1, t + 0.05), '#eef1f2')
    body.addColorStop(1, '#f4f6f7')
    color.fillStyle = body
    color.fillRect(x, shinogi, 1, H - shinogi)

    const r = rough.createLinearGradient(0, shinogi, 0, H)
    r.addColorStop(0, 'rgb(44,44,44)')
    r.addColorStop(Math.max(0, t - 0.04), 'rgb(50,50,50)')
    r.addColorStop(Math.min(1, t + 0.04), 'rgb(140,140,140)')
    r.addColorStop(1, 'rgb(150,150,150)')
    rough.fillStyle = r
    rough.fillRect(x, shinogi, 1, H - shinogi)
  }

  // Nie: bright crystals scattered along the temper line.
  color.fillStyle = 'rgba(255,255,255,0.55)'
  for (let i = 0; i < 2600; i++) {
    const s = rand()
    const y = hamonAt(s) * H + (rand() - 0.5) * 14
    color.fillRect(s * W, y, 1 + rand() * 1.5, 1)
  }

  // Hada: long faint grain in the body.
  color.globalAlpha = 0.07
  color.strokeStyle = '#3d4247'
  for (let i = 0; i < 320; i++) {
    const x = rand() * W
    const y = SHINOGI * H + rand() * (H * 0.45)
    color.lineWidth = 0.6 + rand()
    color.beginPath()
    color.moveTo(x, y)
    color.bezierCurveTo(x + 60, y + (rand() - 0.5) * 6, x + 140, y + (rand() - 0.5) * 8, x + 220 + rand() * 200, y)
    color.stroke()
  }
  color.globalAlpha = 1

  // Canvas rows run back-to-edge top-down, the same way as v, so no flip.
  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.flipY = false
  map.anisotropy = 8
  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.flipY = false
  roughnessMap.anisotropy = 8
  return { map, roughnessMap }
}

/**
 * The handle: ray skin (same) showing through diamonds of red silk wrap (ito).
 * u runs around the handle, v along it; the tile repeats along the length.
 */
export function createTsukaTextures() {
  const S = 256
  const [colorCanvas, color] = makeCanvas(S, S)
  const [bumpCanvas, bump] = makeCanvas(S, S)
  const rand = mulberry32(7)

  color.fillStyle = '#d9d0bd'
  color.fillRect(0, 0, S, S)
  bump.fillStyle = '#404040'
  bump.fillRect(0, 0, S, S)
  for (let i = 0; i < 900; i++) {
    const x = rand() * S
    const y = rand() * S
    const r = 1 + rand() * 2.4
    color.fillStyle = `rgba(255,252,244,${0.25 + rand() * 0.4})`
    color.beginPath()
    color.arc(x, y, r, 0, Math.PI * 2)
    color.fill()
    bump.fillStyle = `rgba(150,150,150,${0.5 + rand() * 0.4})`
    bump.beginPath()
    bump.arc(x, y, r, 0, Math.PI * 2)
    bump.fill()
  }

  // Two crossing bands per tile leave a diamond of skin at the front and back.
  const band = (ctx, fill, width) => {
    ctx.strokeStyle = fill
    ctx.lineWidth = width
    ctx.lineCap = 'butt'
    for (const dir of [1, -1]) {
      for (const offset of [-S, 0, S]) {
        ctx.beginPath()
        ctx.moveTo(dir > 0 ? offset : S + offset, 0)
        ctx.lineTo(dir > 0 ? S + offset : offset, S)
        ctx.stroke()
      }
    }
  }
  band(color, '#5e161c', S * 0.36)
  band(color, '#8a232c', S * 0.3)
  band(bump, '#ffffff', S * 0.34)

  // Silk sheen and the fold lines of the wrap.
  color.globalAlpha = 0.18
  color.strokeStyle = '#d65a63'
  color.lineWidth = 2
  for (let i = -S; i < S * 2; i += 9) {
    color.beginPath()
    color.moveTo(i, 0)
    color.lineTo(i + S, S)
    color.stroke()
  }
  color.globalAlpha = 1

  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(1, 9)
  map.anisotropy = 8
  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(1, 9)
  return { map, bumpMap }
}
