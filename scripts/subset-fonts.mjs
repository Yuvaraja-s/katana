#!/usr/bin/env node
// Builds a tiny Japanese subset of Shippori Mincho B1.
//
// The full Japanese font is about 1.9 MB per weight. The film only sets a few
// dozen kanji, so this script collects every CJK character used in src/ and
// writes src/assets/fonts/shippori-ja-<weight>.woff2 with just those glyphs.
// It runs before every build; run `npm run fonts` after adding Japanese text.

import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import subsetFont from 'subset-font'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(root, 'src')
const outDir = path.join(srcDir, 'assets', 'fonts')
const fontDir = path.join(root, 'node_modules', '@fontsource', 'shippori-mincho-b1', 'files')
const WEIGHTS = [400, 600]

// CJK punctuation, kana, ideographs and full-width forms. Keep in step with the
// unicode-range in src/index.css.
const CJK_RANGES = [[0x3000, 0x30ff], [0x4e00, 0x9fff], [0xff00, 0xffef]]
const CJK = new RegExp(`[${CJK_RANGES.map(([a, b]) => `${String.fromCodePoint(a)}-${String.fromCodePoint(b)}`).join('')}]`, 'gu')

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(full)
    else if (/\.(jsx?|css|html)$/.test(entry.name)) yield full
  }
}

// The ideographic space is built at runtime in the scenes, so it is never in the source text.
const chars = new Set([String.fromCodePoint(0x3000)])
for await (const file of walk(srcDir)) {
  for (const match of (await readFile(file, 'utf8')).matchAll(CJK)) chars.add(match[0])
}
for (const match of (await readFile(path.join(root, 'index.html'), 'utf8')).matchAll(CJK)) chars.add(match[0])

const text = [...chars].sort().join('')
await mkdir(outDir, { recursive: true })

for (const weight of WEIGHTS) {
  const source = await readFile(path.join(fontDir, `shippori-mincho-b1-japanese-${weight}-normal.woff2`))
  const subset = await subsetFont(source, text, { targetFormat: 'woff2' })
  const target = path.join(outDir, `shippori-ja-${weight}.woff2`)
  await writeFile(target, subset)
  console.log(`shippori-ja-${weight}.woff2  ${chars.size} glyphs  ${(subset.length / 1024).toFixed(1)} KB`)
}
