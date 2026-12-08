import { prefersSaveData } from './motion'

// Video loading, one file at a time.
//
// Scrubbing needs instant, frame-accurate seeks, so each shot is downloaded in
// full (with byte progress for the preloader) and handed to <video> as a blob
// URL. Requests queue up so the second shot never competes with the first.
// When fetch is not possible (CORS, offline) the element streams the URL itself;
// when the file is missing or not a video the scene keeps its drawn stand-in.

const IDLE = Object.freeze({ status: 'idle', url: null, streamed: false, error: null })

const entries = new Map()
const listeners = new Map()
const progress = new Map()
const progressListeners = new Map()
const jobs = new Map()
let queue = Promise.resolve()

const addListener = (map, id, fn) => {
  if (!map.has(id)) map.set(id, new Set())
  map.get(id).add(fn)
  return () => map.get(id)?.delete(fn)
}

function update(id, patch) {
  entries.set(id, Object.freeze({ ...getVideo(id), ...patch }))
  listeners.get(id)?.forEach((fn) => fn())
}

function setProgress(id, value) {
  progress.set(id, value)
  progressListeners.get(id)?.forEach((fn) => fn(value))
}

export const getVideo = (id) => entries.get(id) ?? IDLE
export const subscribeVideo = (id, fn) => addListener(listeners, id, fn)
export const getVideoProgress = (id) => progress.get(id) ?? 0
export const subscribeVideoProgress = (id, fn) => addListener(progressListeners, id, fn)

let probe
/** First source whose media query matches and whose type this browser can play. */
export function pickSource(sources = []) {
  probe ??= document.createElement('video')
  return (
    sources.find(
      (s) => (!s.media || window.matchMedia(s.media).matches) && (!s.type || probe.canPlayType(s.type) !== ''),
    ) ?? null
  )
}

/** Queues a download for the scene's video. Safe to call repeatedly. */
export function requestVideo(id, sources) {
  if (jobs.has(id)) return jobs.get(id)
  const job = queue.then(() => loadVideo(id, sources))
  queue = job.catch(() => {})
  jobs.set(id, job)
  return job
}

/** Called by the <video> element when the browser cannot decode what it was given. */
export function markVideoFailed(id, message) {
  fail(id, message)
}

function fail(id, message) {
  setProgress(id, 1)
  update(id, { status: 'error', error: message })
  if (import.meta.env.DEV) console.info(`[katana] ${id}: ${message} The drawn stand-in scene plays instead.`)
  return getVideo(id)
}

async function loadVideo(id, sources) {
  if (prefersSaveData()) return fail(id, 'Data saver is on, so no video was downloaded.')
  const source = pickSource(sources)
  if (!source) return fail(id, 'No video source matches this browser.')

  update(id, { status: 'loading', src: source.src })

  let response
  try {
    response = await fetch(source.src)
  } catch {
    // Network or CORS refusal: let the element stream and buffer it instead.
    setProgress(id, 1)
    update(id, { status: 'ready', url: source.src, streamed: true })
    return getVideo(id)
  }

  if (!response.ok) return fail(id, `${source.src} answered ${response.status}.`)
  const type = response.headers.get('content-type') ?? ''
  if (!type.startsWith('video/') && !type.includes('octet-stream')) {
    return fail(id, `${source.src} is not a video file (${type || 'no content type'}).`)
  }

  try {
    const blob = await readWithProgress(response, type, (value) => setProgress(id, value))
    setProgress(id, 1)
    update(id, { status: 'ready', url: URL.createObjectURL(blob), streamed: false })
  } catch (error) {
    return fail(id, `Download of ${source.src} stopped: ${error.message}`)
  }
  return getVideo(id)
}

async function readWithProgress(response, type, onProgress) {
  const total = Number(response.headers.get('content-length')) || 0
  if (!response.body || !total) return response.blob()

  const reader = response.body.getReader()
  const chunks = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.byteLength
    onProgress(Math.min(received / total, 0.999))
  }
  return new Blob(chunks, { type: type.startsWith('video/') ? type : 'video/mp4' })
}
