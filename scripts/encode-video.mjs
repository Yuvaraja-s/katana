#!/usr/bin/env node
// Encodes footage for scroll scrubbing.
//
//   npm run encode -- <input> <shot> [--start 0] [--duration 10] [--gop 1]
//   npm run encode -- ~/footage/ronin.mov wanderer --start 3.5
//
// Writes public/videos/<shot>-1080.mp4, <shot>-720.mp4 and <shot>-poster.jpg.
// Seeking is only instant when every frame (or nearly every frame) is a keyframe,
// so the default GOP is 1. Raise --gop to trade scrub smoothness for file size.

import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'public', 'videos')

function parseArgs(argv) {
  const positional = []
  const options = { start: '0', duration: '10', gop: '1' }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--')) options[arg.slice(2)] = argv[++i]
    else positional.push(arg)
  }
  return { input: positional[0], shot: positional[1], ...options }
}

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', args, { stdio: 'inherit' })
    child.on('error', (error) =>
      reject(error.code === 'ENOENT' ? new Error('ffmpeg was not found on PATH. Install it from ffmpeg.org.') : error),
    )
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))))
  })
}

const { input, shot, start, duration, gop } = parseArgs(process.argv.slice(2))

if (!input || !shot) {
  console.error('Usage: npm run encode -- <input> <shot> [--start 0] [--duration 10] [--gop 1]')
  console.error('Shots used by the film: wanderer, duel')
  process.exit(1)
}
if (!existsSync(input)) {
  console.error(`No file at ${input}`)
  process.exit(1)
}

await mkdir(outDir, { recursive: true })

const common = ['-y', '-ss', start, '-t', duration, '-i', input, '-an']
const h264 = (crf) => [
  '-c:v', 'libx264',
  '-preset', 'slow',
  '-crf', String(crf),
  '-pix_fmt', 'yuv420p',
  '-g', gop,
  '-keyint_min', gop,
  '-sc_threshold', '0',
  '-movflags', '+faststart',
]

const renditions = [
  { name: `${shot}-1080.mp4`, scale: 'scale=1920:-2:flags=lanczos', crf: 23 },
  { name: `${shot}-720.mp4`, scale: 'scale=1280:-2:flags=lanczos', crf: 26 },
]

for (const { name, scale, crf } of renditions) {
  console.log(`\nEncoding ${name}`)
  await run([...common, '-vf', `${scale},fps=24`, ...h264(crf), path.join(outDir, name)])
}

console.log(`\nWriting ${shot}-poster.jpg`)
await run(['-y', '-ss', start, '-i', input, '-frames:v', '1', '-vf', 'scale=1920:-2', '-q:v', '3', path.join(outDir, `${shot}-poster.jpg`)])

console.log(`\nDone. Files are in public/videos. Set poster: '/videos/${shot}-poster.jpg' in src/data/film.js if you want it.`)
