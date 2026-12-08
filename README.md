# Katana

A short film played with the scrollbar. Two pinned shots, the wanderer on the ridge and the duel at the river, are scrubbed frame by frame as you scroll. Hairline callouts stay pinned to points in the footage at any crop, and a real-time 3D katana is drawn, lit and labelled part by part.

Built with React 19, Vite, GSAP and ScrollTrigger, Lenis, Tailwind CSS v4, and three.js through React Three Fiber.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # subsets the Japanese font, then builds to dist/
npm run preview    # serves dist/
npm run lint
```

Both shots ship in `public/videos` (about 15 MB in all). While a video loads, if it fails, or with Save-Data on, the shot plays a drawn ink stand-in that follows the same choreography, so the film never shows an empty frame. In development, the browser console says which shots are using a stand-in.

## The footage

Both shots were generated locally with Wan 2.1 (text-to-video, 1.3B parameters) at 832×480: 81 frames at 16 fps, 30 sampling steps. Each was then finished with ffmpeg:

- Motion interpolation to 48 fps, slowed by half, which gives 10 seconds at 24 fps.
- Upscaled to 1920×1080 and sharpened.
- **wanderer:** a slow push-in, a black-and-white grade that lifts the shadows, and a red tint that comes up over the last 2.5 seconds as the moon turns.
- **duel:** blues and greens taken out of the water, leaving the red moon.

The source is 480p, so the frames are soft at full screen, and the blades bend where they meet in the duel. The duel ends with the blades locked rather than a fall.

## Adding footage

Scrubbing is only smooth when the browser can seek to any frame instantly, which means a keyframe on (nearly) every frame. The encode script does that for you (requires [ffmpeg](https://ffmpeg.org) on your PATH):

```bash
npm run encode -- path/to/ronin.mov wanderer --start 3.5
npm run encode -- path/to/duel.mov duel
```

| Option       | Default | Meaning                                                          |
| ------------ | ------- | ---------------------------------------------------------------- |
| `--start`    | `0`     | Seconds into the source where the shot begins                    |
| `--duration` | `10`    | Length of the shot in seconds                                    |
| `--gop`      | `1`     | Keyframe interval. Raise it for smaller files, rougher scrubbing |

This writes `public/videos/<shot>-1080.mp4`, `<shot>-720.mp4` (served to screens up to 820px wide) and `<shot>-poster.jpg`. To use the poster, set `poster: '/videos/<shot>-poster.jpg'` on the scene in `src/data/film.js`. The frame size and duration are read from the video itself, so other aspect ratios and lengths work.

Each shot expects 10 seconds of footage at 24 fps:

- **wanderer**: a lone figure in a straw hat on a ridge under a full moon; slow push-in.
- **duel**: two swordsmen face each other at a river, close the distance, raise and cross.

The duel's slash, flash and 斬 land on `strike` in `src/data/film.js`, the moment the blades meet, in video time (0–1). Set it to match new footage.

### Re-pinning the callouts

Each callout has one track for the drawn stand-in and one for the footage, in its `video` overrides. A callout can also be shown on only one of them (`video: false` or `drawn: false`). After replacing footage:

1. Open the site with `?annotate` (for example `http://localhost:5173/?annotate`).
2. Scroll to a frame and click the point a callout should follow. `[t, x, y]` is copied to the clipboard, with `t` as video progress (0–1) and `x`, `y` as fractions of the source frame.
3. Paste a few keyframes into the callout's `video.track` in `src/data/film.js`. Positions are interpolated between them.

Because positions are fractions of the source frame, not of the screen, a callout stays on its subject however the video is cropped to fill the window. On tall screens the duel letterboxes instead of cropping (`minSpan`), so both fighters stay in view.

## How it fits together

```text
src/
  data/film.js            Every word, timing and callout in the film
  sections/               One component per scene: Wanderer, Intertitle, Duel, Anatomy, Way, Credits
  hooks/useSceneTimeline  Pins a section and builds its scroll-scrubbed GSAP timeline
  lib/
    sceneController.js    Scroll progress → video time, shared by everything in a scene
    media.js              Sequential video loading with byte progress; falls back to streaming
    cover.js              object-fit: cover maths, so video, drawings and callouts crop alike
    scroll.js             Lenis setup, scroll locking, scroll-to-scene
  components/
    cinema/               SceneMedia (the scrubbed video), AnnotationLayer, Transport
    blade/                The 3D katana: procedural geometry, generated textures, camera shots
    fallback/             The drawn ink stand-ins and their shared choreography
    effects/              Film grain, vignette, GPU smoke and dust
```

Each pinned scene has one GSAP timeline running from 0 to 1 over the scroll distance. A controller turns that progress into video time. Subscribers (the video, the stand-in drawing, the callouts, the transport bar) write to the DOM directly in a `requestAnimationFrame` loop, so scrolling never re-renders React.

Scene lengths, cue timings and callout windows are all set in `src/data/film.js`; the comment at the top of that file explains each field.

## Performance

- **Video:** only the hero video loads up front, and it drives the preloader's percentage. The duel loads after it. Both scrub loops pause while off screen and never issue a new seek while the browser is still finishing the last one. A buffering indicator appears if a frame takes longer than 280 ms.
- **3D:** three.js loads lazily, only once the blade section comes near the viewport. It renders on demand, only when the scroll moves the camera. Without WebGL, or if the 3D stage fails, an SVG blueprint of the sword takes its place.
- **Atmosphere:** the smoke and dust layer mounts after the intro. It is skipped for reduced motion, Save-Data, and devices without WebGL.
- **Fonts:** the Japanese font is subset to the characters the film uses, about 15 KB instead of 1.9 MB. After adding Japanese text, run `npm run fonts` (the build does this automatically).
- **Data saving:** with Save-Data on, videos are not downloaded and the drawn scenes play instead.

## Accessibility

- With `prefers-reduced-motion`, smooth scrolling, blur, camera shake and the smoke layer are off, film grain holds still, and the scenes scrub directly with no easing lag.
- Split text keeps a plain screen-reader copy, and each scene lists its callouts as text.
- The navigation works by keyboard. On phones it opens as a full-screen menu that closes with Escape.
