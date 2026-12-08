import { useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createBladeGeometry, createFittings, createWireGeometry } from './geometry'
import { createBladeTextures, createTsukaTextures } from './textures'

/**
 * A procedural katana: polished steel with a frosted hamon, red silk over ray
 * skin on the handle, an iron guard and a copper collar. It can be revealed as
 * a line drawing first, then as solid metal, through setReveal().
 */
export default function Katana({ ref }) {
  const wireRef = useRef(null)
  const solidRef = useRef(null)

  const assets = useMemo(() => {
    const blade = createBladeGeometry()
    const fittings = createFittings()
    const wire = createWireGeometry(fittings)
    const bladeTex = createBladeTextures()
    const tsukaTex = createTsukaTextures()
    const solid = { transparent: true, opacity: 0 }
    const materials = {
      steel: new THREE.MeshPhysicalMaterial({
        ...solid,
        color: '#ffffff',
        map: bladeTex.map,
        roughnessMap: bladeTex.roughnessMap,
        metalness: 1,
        roughness: 1,
        clearcoat: 0.4,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.35,
      }),
      silk: new THREE.MeshStandardMaterial({
        ...solid,
        map: tsukaTex.map,
        bumpMap: tsukaTex.bumpMap,
        bumpScale: 1.4,
        roughness: 0.8,
        metalness: 0.05,
      }),
      iron: new THREE.MeshStandardMaterial({ ...solid, color: '#1c1b1a', metalness: 0.85, roughness: 0.42 }),
      brass: new THREE.MeshStandardMaterial({ ...solid, color: '#8c7351', metalness: 1, roughness: 0.3 }),
      copper: new THREE.MeshStandardMaterial({ ...solid, color: '#9b6a46', metalness: 1, roughness: 0.26 }),
      bamboo: new THREE.MeshStandardMaterial({ ...solid, color: '#b49d72', metalness: 0, roughness: 0.7 }),
    }
    const wireMaterial = new THREE.LineBasicMaterial({
      color: '#e8e4dc',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
    const geometries = [
      blade,
      wire,
      fittings.tsuka,
      ...fittings.kashira,
      fittings.fuchi,
      ...fittings.seppa,
      ...fittings.tsuba,
      fittings.habaki,
      fittings.mekugi,
    ]
    const textures = [bladeTex.map, bladeTex.roughnessMap, tsukaTex.map, tsukaTex.bumpMap]
    return { blade, fittings, wire, materials, wireMaterial, geometries, textures }
  }, [])

  useEffect(
    () => () => {
      assets.geometries.forEach((g) => g.dispose())
      assets.textures.forEach((t) => t.dispose())
      Object.values(assets.materials).forEach((m) => m.dispose())
      assets.wireMaterial.dispose()
    },
    [assets],
  )

  useImperativeHandle(
    ref,
    () => ({
      /** wire: share of the line drawing drawn (0..1); solid: opacity of the metal. */
      setReveal({ wire, wireOpacity, solid }) {
        const count = assets.wire.attributes.position.count
        const drawn = Math.floor((wire * count) / 2) * 2
        assets.wire.setDrawRange(0, drawn)
        assets.wireMaterial.opacity = wireOpacity
        if (wireRef.current) wireRef.current.visible = drawn > 0 && wireOpacity > 0.002
        if (solidRef.current) solidRef.current.visible = solid > 0.002
        for (const material of Object.values(assets.materials)) {
          material.opacity = solid
          material.depthWrite = solid > 0.6
        }
      },
    }),
    [assets],
  )

  const { fittings: f, materials: m } = assets
  return (
    <group>
      <lineSegments ref={wireRef} geometry={assets.wire} material={assets.wireMaterial} />
      <group ref={solidRef} visible={false}>
        <mesh geometry={assets.blade} material={m.steel} />
        <mesh geometry={f.tsuka} material={m.silk} />
        {f.kashira.map((g, i) => (
          <mesh key={i} geometry={g} material={m.iron} />
        ))}
        <mesh geometry={f.fuchi} material={m.iron} />
        {f.seppa.map((g, i) => (
          <mesh key={i} geometry={g} material={m.brass} />
        ))}
        {f.tsuba.map((g, i) => (
          <mesh key={i} geometry={g} material={m.iron} />
        ))}
        <mesh geometry={f.habaki} material={m.copper} />
        <mesh geometry={f.mekugi} material={m.bamboo} />
      </group>
    </group>
  )
}
