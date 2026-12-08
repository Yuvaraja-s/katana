import {
  FRAME,
  DUEL,
  duelLeftX,
  duelRightX,
  moonLimb,
  nx,
  ny,
  wandererPoint,
} from '../components/fallback/choreography'

// Keeps a number with its unit when a line wraps.
const NBSP = String.fromCharCode(0xa0)

/*
 * Everything the film says and where it points.
 *
 * Positions
 *   length       scroll distance of the pinned shot, in viewport heights
 *   videoRange   the part of the shot's timeline (0..1) that plays the video;
 *                the rest is transitions
 *   cues[].at    [in, out] on the shot's timeline (0..1)
 *
 * Framing
 *   focus        which part of the frame a crop keeps (like object-position);
 *                mobileFocus replaces it below 768px wide
 *   minSpan      the share of the frame's width that always stays in view; on tall
 *                screens the frame letterboxes rather than crop past it
 *
 * Annotations
 *   at           [in, out] in video time t (0..1)
 *   track        where the callout is anchored: a function t → [x, y], or keyframes
 *                [[t, x, y], ...]; x and y are fractions of the source frame, so the
 *                callout stays on its subject at any crop
 *   offset       label position relative to the anchor, in px (flips to stay on screen)
 *   type 'span'  a measured line between `from` and `to`; `live(px)` formats the length
 *   video        overrides used while the footage is on screen (track, at, offset, ...);
 *                `video: false` hides the callout on the footage, `drawn: false` on the
 *                drawn stand-in. Without either, one definition serves both.
 *   narrow       `narrow: false` hides the callout on screens under 768px wide
 *
 * The top-level tracks follow the drawn stand-ins; the `video` tracks were measured on
 * the footage in public/videos. After replacing footage, open the site with ?annotate,
 * scrub to a frame and click a point to copy [t, x, y].
 */

/**
 * The wanderer footage holds still; its push-in is added in post (1x to 1.18x, eased,
 * centred at 50% / 60% of the frame). A point measured once on the still frame
 * follows the move exactly.
 */
const PUSH_IN = { zoom: 0.18, cx: 0.5, cy: 0.6 }
const pushIn = (u, v) => (t) => {
  const s = Math.min(Math.max(t, 0), 1) * 0.99 // the zoom completes one frame past the clip
  const z = 1 + PUSH_IN.zoom * s * s * (3 - 2 * s)
  return [z * u - PUSH_IN.cx * (z - 1), z * v - PUSH_IN.cy * (z - 1)]
}

// In the duel footage a fighter stands about 326 px of 1080 tall: ~190 px to the metre.
const DUEL_PX_PER_METRE = 190

export const SCENES = {
  wanderer: {
    id: 'wanderer',
    shot: 1,
    act: '第一幕',
    kanji: '浪人',
    title: 'The Wanderer',
    description: 'A lone samurai in a straw hat stands on a ridge under a full moon.',
    length: 4.5,
    duration: 10,
    videoRange: [0, 0.92],
    frame: FRAME,
    focus: { x: 0.5, y: 0.5 },
    mobileFocus: { x: 0.54, y: 0.5 },
    sources: [
      { src: '/videos/wanderer-720.mp4', type: 'video/mp4', media: '(max-width: 820px)' },
      { src: '/videos/wanderer-1080.mp4', type: 'video/mp4' },
    ],
    poster: null,
    cues: [
      { text: 'No lord. No banner.\nOnly the road.', at: [0.12, 0.32] },
      { text: 'He has walked it\nfor eleven winters.', at: [0.38, 0.58] },
      { text: 'Tonight, it ends\nat the river.', at: [0.64, 0.86] },
    ],
    annotations: [
      {
        id: 'ronin',
        label: 'Rōnin',
        kanji: '浪人',
        detail: 'Masterless samurai',
        at: [0.05, 0.34],
        track: (t) => wandererPoint(1010, 645, t),
        offset: [-230, -70],
        video: { track: pushIn(0.502, 0.748), offset: [-220, -150] },
      },
      {
        id: 'tsuki',
        label: 'Tsuki',
        kanji: '月',
        detail: 'Full, rising',
        at: [0.22, 0.5],
        track: moonLimb,
        offset: [-190, -90],
        video: { track: pushIn(0.467, 0.234) },
      },
      {
        id: 'kasa',
        label: 'Kasa',
        kanji: '笠',
        detail: 'Woven straw hat',
        at: [0.38, 0.62],
        track: (t) => wandererPoint(1070, 563, t),
        offset: [220, -90],
        video: { track: pushIn(0.535, 0.664) },
      },
      {
        id: 'uchigatana',
        label: 'Uchigatana',
        kanji: '打刀',
        detail: 'Worn edge-up at the hip',
        at: [0.6, 0.9],
        track: (t) => wandererPoint(1052, 671, t),
        offset: [240, 70],
        video: { track: pushIn(0.548, 0.826), offset: [240, 40] },
      },
    ],
  },

  duel: {
    id: 'duel',
    shot: 2,
    act: '第二幕',
    kanji: '決闘',
    title: 'The Duel',
    description: 'Two samurai close the distance on a riverbank under a red moon and cross swords.',
    length: 5,
    duration: 10,
    videoRange: [0.08, 0.95],
    frame: FRAME,
    focus: { x: 0.5, y: 0.5 },
    mobileFocus: { x: 0.5, y: 0.5 },
    // Both fighters stay in a portrait crop (they stand at 0.24-0.76 of the width).
    minSpan: 0.62,
    sources: [
      { src: '/videos/duel-720.mp4', type: 'video/mp4', media: '(max-width: 820px)' },
      { src: '/videos/duel-1080.mp4', type: 'video/mp4' },
    ],
    poster: null,
    // The cut, in video time: where the blades first meet in the footage, and where
    // the drawn stand-in crosses. The overlay flash, slash and kanji are timed to it.
    strike: DUEL.cross[0],
    cues: [
      { text: 'Two men stand\nat the river.', at: [0.12, 0.27] },
      { text: 'Neither moves first.', at: [0.31, 0.45] },
      { text: 'The wind decides.', at: [0.48, 0.62] },
      { text: 'Only one\nwalks home.', at: [0.83, 0.95] },
    ],
    annotations: [
      {
        id: 'maai',
        type: 'span',
        label: 'Ma-ai',
        kanji: '間合い',
        detail: 'Distance',
        at: [0.06, 0.6],
        from: (t) => [nx(duelLeftX(t)), ny(660)],
        to: (t) => [nx(duelRightX(t)), ny(660)],
        offset: [0, -64],
        // 800 frame px between the fighters reads as nine metres of riverbank.
        live: (px) => `${((px * 9) / 800).toFixed(1)} m`,
        // Front foot to front foot; they hold, then step in as the blades rise.
        video: {
          from: [
            [0, 0.312, 0.862],
            [0.42, 0.312, 0.862],
            [0.55, 0.361, 0.842],
            [0.62, 0.366, 0.84],
          ],
          to: [
            [0, 0.695, 0.862],
            [0.42, 0.695, 0.862],
            [0.55, 0.66, 0.846],
            [0.62, 0.656, 0.845],
          ],
          live: (px) => `${(px / DUEL_PX_PER_METRE).toFixed(1)} m`,
        },
      },
      {
        id: 'gedan',
        drawn: false,
        // On a phone the label has no room beside either fighter and lands on ma-ai.
        narrow: false,
        label: 'Gedan',
        kanji: '下段',
        detail: 'Blade lowered toward the knees',
        at: [0.1, 0.38],
        // Both fighters hold gedan; the left one's point, which has open ground
        // beside it for the label (the right one's would land on the ma-ai span).
        track: [[0, 0.35, 0.789]],
        offset: [-190, -100],
      },
      {
        id: 'chudan',
        label: 'Chūdan',
        kanji: '中段',
        detail: 'Blade level with the eyes',
        at: [0.12, 0.36],
        track: (t) => [nx(duelRightX(t) - 99), ny(675)],
        offset: [150, 110],
        // The right fighter's point, raised and closing.
        video: {
          at: [0.44, 0.6],
          track: [
            [0.44, 0.625, 0.64],
            [0.55, 0.555, 0.64],
            [0.6, 0.54, 0.645],
          ],
          offset: [150, -130],
        },
      },
      {
        id: 'jodan',
        video: false,
        label: 'Jōdan',
        kanji: '上段',
        detail: 'Blade raised overhead',
        at: [0.44, 0.61],
        track: (t) => [nx(duelLeftX(t) + 55), ny(524)],
        offset: [-150, -200],
      },
      {
        id: 'zanshin',
        video: false,
        label: 'Zanshin',
        kanji: '残心',
        detail: 'Awareness after the cut',
        at: [0.74, 0.95],
        track: [[0, nx(DUEL.after.left), ny(660)]],
        offset: [180, -100],
      },
      {
        id: 'tsubazeriai',
        drawn: false,
        label: 'Tsubazeriai',
        kanji: '鍔迫り合い',
        detail: 'Blades locked, guard to guard',
        // The bind starts at 0.68; the label waits for 斬 to clear.
        at: [0.78, 0.97],
        // The right fighter's guard as the blades bind.
        track: [
          [0.676, 0.61, 0.679],
          [0.78, 0.572, 0.642],
          [0.887, 0.556, 0.649],
          [0.997, 0.575, 0.68],
        ],
        offset: [190, -140],
      },
    ],
  },
}

/**
 * Callouts on the 3D katana. `at` is a window on the blade section's scroll
 * (0..1), timed to when the tracking camera passes each part. Anchors live in
 * components/blade/anchors.js. The fittings step aside for the final wide shot.
 */
export const BLADE_PARTS = [
  { id: 'kashira', label: 'Kashira', kanji: '頭', detail: 'Pommel cap', at: [0.36, 0.58], offset: [-60, -120] },
  { id: 'tsuka', label: 'Tsuka', kanji: '柄', detail: 'Ray skin under silk wrap', at: [0.39, 0.6], offset: [70, 120] },
  { id: 'mekugi', label: 'Mekugi', kanji: '目釘', detail: 'Bamboo peg', at: [0.42, 0.62], offset: [80, -130] },
  { id: 'tsuba', label: 'Tsuba', kanji: '鍔', detail: 'Iron guard', at: [0.45, 1.01], offset: [-90, -140] },
  { id: 'habaki', label: 'Habaki', kanji: '鎺', detail: 'Copper collar', at: [0.48, 0.66], offset: [100, 120] },
  { id: 'shinogi', label: 'Shinogi', kanji: '鎬', detail: 'Ridge line', at: [0.56, 1.01], offset: [-60, -140] },
  { id: 'hamon', label: 'Hamon', kanji: '刃文', detail: 'Temper line', at: [0.64, 1.01], offset: [90, 130] },
  { id: 'kissaki', label: 'Kissaki', kanji: '切先', detail: 'Point', at: [0.76, 1.01], offset: [-110, -130] },
]

export const BLADE_SPECS = [
  { term: 'Nagasa', kanji: '長さ', value: '71.2 cm blade' },
  { term: 'Sori', kanji: '反り', value: '1.8 cm curve' },
  { term: 'Steel', kanji: '玉鋼', value: 'Tamahagane, folded twelve times' },
  { term: 'Hamon', kanji: '刃文', value: 'Notare-midare, a wave with broken steps' },
]

export const NAV = [
  { id: 'wanderer', label: 'Wanderer', kanji: '浪' },
  { id: 'duel', label: 'Duel', kanji: '闘' },
  { id: 'blade', label: 'Blade', kanji: '刀' },
  { id: 'way', label: 'Way', kanji: '道' },
]

export const WAY_LINES = [
  { text: 'The duel', indent: 0 },
  { text: 'is decided', indent: 2 },
  { text: 'before the blade', indent: 1 },
  { text: 'leaves', indent: 4 },
  { text: 'the scabbard.', indent: 2 },
]

export const CREDITS = [
  { role: 'Direction', name: 'Your scroll' },
  { role: 'Camera', name: 'GSAP ScrollTrigger' },
  { role: 'Steadicam', name: 'Lenis' },
  { role: 'Steel', name: 'three.js' },
  { role: 'Stage', name: 'React and Vite' },
  { role: 'Wardrobe', name: 'Tailwind CSS' },
  { role: 'Lettering', name: 'Shippori Mincho B1, Archivo' },
  { role: 'Weather', name: `Northeast wind, 4${NBSP}m/s` },
]
