// Renders motion/scene.html frame by frame and encodes it.
//   node motion/render.mjs                → motion/out/nudge-motion.webm (1920×1080, 30 fps)
//   node motion/render.mjs --stills 2,6,…  → motion/frames-test/t-<s>.jpg (quick checks)
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve, join } from 'node:path'
import os from 'node:os'

const FPS = 30
// START (seconds into the film) and SPEED (1 = as designed) make the web reel; OUT names the file.
const START = Number(process.env.START ?? 0)
const SPEED = Number(process.env.SPEED ?? 1)
const scene = pathToFileURL(resolve('motion/scene.html')).href
const args = process.argv.slice(2)
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
await p.goto(scene)
await p.evaluate(() => document.fonts.ready)
await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))

if (args[0] === '--stills') {
  mkdirSync('motion/frames-test', { recursive: true })
  for (const t of args[1].split(',').map(Number)) {
    await p.evaluate((t) => window.render(t), t)
    await p.screenshot({ path: `motion/frames-test/t-${String(t).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 85 })
  }
  await b.close()
  process.exit(0)
}

const dur = await p.evaluate(() => window.DURATION)
const frames = Math.round(((dur - START) / SPEED) * FPS)
mkdirSync('motion/out', { recursive: true })
const msp = join(os.homedir(), 'AppData/Local/ms-playwright')
const ffdir = readdirSync(msp).filter((d) => d.startsWith('ffmpeg')).sort().pop()
const ffmpeg = join(msp, ffdir, 'ffmpeg-win64.exe')
const out = resolve(process.env.OUT ?? 'motion/out/nudge-motion.webm')
const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0', // this ffmpeg build has no '-' alias
  '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', '18', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', out], { stdio: ['pipe', 'ignore', 'pipe'] })
let err = ''; ff.stderr.on('data', (d) => (err += d))
let closed = false
ff.on('close', (code) => { closed = true; if (code) { console.error(err.slice(-2000)); process.exit(1) } })
const t0 = Date.now()
for (let i = 0; i < frames; i++) {
  await p.evaluate((t) => window.render(t), START + (i / FPS) * SPEED)
  const buf = await p.screenshot({ type: 'jpeg', quality: 96 })
  if (closed) throw new Error('ffmpeg exited early')
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r))
  if (i % 150 === 0) console.log(`frame ${i}/${frames} · ${((Date.now() - t0) / 1000).toFixed(0)}s`)
}
ff.stdin.end()
if (!closed) await new Promise((r) => ff.on('close', r))
await b.close()
console.log(err.split('\n').filter((l) => /video:|error/i.test(l)).join('\n') || 'encoded')
console.log(out)
