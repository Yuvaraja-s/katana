// A tiny bus for one-off moments every part of the film reacts to, such as the
// preloader handing over to the first shot. Late subscribers to an event that
// already fired are called straight away, so mount order never matters.

const listeners = new Map()
const fired = new Set()

export function emit(event) {
  fired.add(event)
  listeners.get(event)?.forEach((fn) => fn())
}

export function on(event, fn) {
  if (fired.has(event)) {
    fn()
    return () => {}
  }
  if (!listeners.has(event)) listeners.set(event, new Set())
  listeners.get(event).add(fn)
  return () => listeners.get(event)?.delete(fn)
}
