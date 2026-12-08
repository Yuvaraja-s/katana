import { SHINOGI, bladePoint, halfThickness, hamonAt } from '../../lib/blade'

/**
 * Where each callout touches the sword, in drawing units [x, y, z]
 * (z toward the viewer). Shared by the 3D model and the SVG blueprint.
 */
const onBlade = (s, frac) => [...bladePoint(s, frac), halfThickness(s, frac)]

export const PART_ANCHORS = {
  kashira: [113, 238, 9],
  tsuka: [300, 240, 12],
  mekugi: [470, 244, 14],
  tsuba: [574, 182, 0],
  habaki: [620, 236, 9.5],
  shinogi: onBlade(0.35, SHINOGI),
  hamon: onBlade(0.55, hamonAt(0.55)),
  kissaki: [1915, 196, 0],
}
