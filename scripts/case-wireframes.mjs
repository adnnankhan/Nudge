// Captures wireframe screens from Adnan's wireframe board (D:/Design/Nudge/nudge-wireframes.html)
// at 2x, for the case study's wireframe carousel.  node scripts/case-wireframes.mjs
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const SRC = 'file:///D:/Design/Nudge/nudge-wireframes.html'
const PICK = [
  ['Sign in', 'wf-signin'], ['Setup intro', 'wf-setup'], ['Agents found', 'wf-agents'],
  ['Lock screen · approvals', 'wf-lock'], ['Approval detail · high risk', 'wf-highrisk'], ['Approval queue', 'wf-queue'],
  ['Answer a question', 'wf-question'], ['Voice answer', 'wf-voice'], ['Session', 'wf-session'],
  ['Stop confirm', 'wf-stop'], ['Not available (Cursor)', 'wf-cursor'], ['New task', 'wf-newtask'],
]
mkdirSync('case-study/assets', { recursive: true })
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 2 })
await p.goto(SRC)
await p.waitForTimeout(500)
for (const [label, out] of PICK) {
  const el = p.locator(`section[aria-label="${label}"] > div`).nth(1)
  await el.scrollIntoViewIfNeeded()
  await el.screenshot({ path: `case-study/assets/${out}.png` })
  console.log(out)
}
await b.close()
