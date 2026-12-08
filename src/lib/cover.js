// object-fit: cover, in numbers. Annotations, the drawn stand-in scenes and the
// <video> element all use the same rectangle, so a point in the source frame
// lands on the same pixel however the viewport crops it.

/**
 * The rectangle a frame of fw×fh occupies inside a W×H box under
 * object-fit: cover with object-position fx/fy (0..1, like CSS percentages).
 * `minSpan` (0..1) keeps at least that share of the frame's width in view: past
 * it the frame stops growing and letterboxes instead of cropping further.
 */
export function coverRect(W, H, fw, fh, fx = 0.5, fy = 0.5, minSpan = 0) {
  const cover = Math.max(W / fw, H / fh)
  const scale = Math.max(W / fw, Math.min(cover, W / (fw * minSpan)))
  const w = fw * scale
  const h = fh * scale
  return { x: (W - w) * fx, y: (H - h) * fy, w, h, scale }
}

/** Normalised frame coordinates (0..1) to pixels in the box. */
export const frameToScreen = (rect, [nx, ny]) => [rect.x + nx * rect.w, rect.y + ny * rect.h]

/** Pixels in the box to normalised frame coordinates. */
export const screenToFrame = (rect, [px, py]) => [(px - rect.x) / rect.w, (py - rect.y) / rect.h]
