import { useEffect, useRef } from 'react'

/** Vignette and film grain over the whole film. The grain tile is generated once. */
export default function Lens() {
  const grain = useRef(null)

  useEffect(() => {
    const size = 160
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    const image = ctx.createImageData(size, size)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = Math.random() * 255
      image.data[i] = v
      image.data[i + 1] = v
      image.data[i + 2] = v
      image.data[i + 3] = Math.random() * 64
    }
    ctx.putImageData(image, 0, 0)
    grain.current.style.backgroundImage = `url(${canvas.toDataURL('image/png')})`
  }, [])

  return (
    <>
      <div aria-hidden="true" className="lens-vignette pointer-events-none fixed inset-0 z-[61]" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[62] overflow-hidden">
        <div ref={grain} className="lens-grain absolute -inset-[50%]" />
      </div>
    </>
  )
}
