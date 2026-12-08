import { useEffect, useState } from 'react'

/** Becomes true once the element comes within `margin` of the viewport, and stays true. */
export function useNearViewport(ref, margin = '120% 0px') {
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: margin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin, near])

  return near
}
