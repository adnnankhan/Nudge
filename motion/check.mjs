// Plays the encoded video in Chromium and grabs frames at given times, to check the real output.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const src = pathToFileURL(resolve('motion/out/nudge-motion.webm')).href
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
await p.setContent(`<body style="margin:0;background:#000"><video id="v" src="${src}" muted style="width:960px;height:540px;display:block"></video></body>`)
const info = await p.evaluate(() => new Promise((r) => { const v = document.getElementById('v'); v.onloadedmetadata = () => r({ d: v.duration, w: v.videoWidth, h: v.videoHeight }); v.onerror = () => r({ err: v.error?.code }) }))
console.log(JSON.stringify(info))
for (const t of [2.2, 6, 11, 17.4, 23, 29.6, 34, 36.6]) {
  await p.evaluate((t) => new Promise((r) => { const v = document.getElementById('v'); v.onseeked = () => r(); v.currentTime = t }), t)
  await p.screenshot({ path: `motion/frames-test/v-${t}.jpg`, type: 'jpeg', quality: 80 })
}
await b.close()
