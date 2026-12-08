import { coverRect } from './cover'
import { progressIn } from './motion'

// Scenes share state through plain mutable objects instead of React state: the
// scroll timeline writes progress 60 times a second and every subscriber
// (video scrubber, annotations, transport, stand-in scene) writes the DOM itself.

/** A progress value with subscribers. */
export function createClock() {
  const subscribers = new Set()
  const clock = {
    p: 0,
    subscribe(fn) {
      subscribers.add(fn)
      fn(clock)
      return () => {
        subscribers.delete(fn)
      }
    },
    emit() {
      subscribers.forEach((fn) => fn(clock))
    },
    setProgress(p) {
      clock.p = p
      clock.emit()
    },
  }
  return clock
}

/**
 * A clock for a filmed scene. `p` is the pinned timeline's progress, `t` the
 * normalised video time (p remapped through scene.videoRange), and `rect` the
 * cover rectangle of the frame inside the stage.
 */
export function createSceneController(scene) {
  const [from, to] = scene.videoRange ?? [0, 1]
  let viewport = { W: 1, H: 1, focus: scene.focus }

  const ctrl = Object.assign(createClock(), {
    scene,
    t: 0,
    W: 1,
    H: 1,
    focus: scene.focus,
    duration: scene.duration,
    frame: { ...scene.frame },
    rect: coverRect(1, 1, scene.frame.width, scene.frame.height),
    buffering: false,
    // What is on screen: the drawn stand-in until the footage can be shown.
    // Callouts follow different tracks for each.
    source: 'drawn',

    setProgress(p) {
      ctrl.p = p
      ctrl.t = progressIn(p, from, to)
      ctrl.emit()
    },
    setViewport(W, H, focus, minSpan = 0) {
      viewport = { W, H, focus, minSpan }
      relayout()
    },
    setFrame(width, height) {
      if (!width || !height) return
      ctrl.frame = { width, height }
      relayout()
    },
    setDuration(seconds) {
      if (Number.isFinite(seconds) && seconds > 0) ctrl.duration = seconds
    },
    setBuffering(value) {
      if (value === ctrl.buffering) return
      ctrl.buffering = value
      ctrl.emit()
    },
    setSource(value) {
      if (value === ctrl.source) return
      ctrl.source = value
      ctrl.emit()
    },
  })

  function relayout() {
    const { W, H, focus, minSpan } = viewport
    ctrl.W = W
    ctrl.H = H
    ctrl.focus = focus
    ctrl.rect = coverRect(W, H, ctrl.frame.width, ctrl.frame.height, focus.x, focus.y, minSpan)
    ctrl.emit()
  }

  return ctrl
}
