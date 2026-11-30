// Nudge case study — the only script on the page (docs/case-study/style.md, Behaviour):
// the top bar shows the section you're reading, and blocks fade in as they scroll into view.

// Section progress: whichever section crosses the middle of the screen names itself in the bar.
const progress = document.querySelector('[data-progress]')
const sections = document.querySelectorAll('main > section[data-name]')
const current = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) if (entry.isIntersecting) progress.textContent = entry.target.dataset.name
  },
  { rootMargin: '-50% 0px -50% 0px' },
)
sections.forEach((s) => current.observe(s))

// Reveal: the CSS only hides .reveal when motion is allowed, so with reduced motion this
// just adds a class that changes nothing.
const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('in')
      reveal.unobserve(entry.target)
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
)
document.querySelectorAll('.reveal, .stagger').forEach((el) => reveal.observe(el))

// Flowcharts: tabs (arrow keys move between them, Home/End jump to the ends).
const tabs = [...document.querySelectorAll('[role="tab"]')]
function select(tab, focus) {
  for (const t of tabs) {
    const on = t === tab
    t.setAttribute('aria-selected', String(on))
    t.tabIndex = on ? 0 : -1
    document.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-active', on)
  }
  if (focus) tab.focus()
  tab.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => select(tab, false))
  tab.addEventListener('keydown', (e) => {
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    select(tabs[(next + tabs.length) % tabs.length], true)
  })
})

// Prototype: on wide screens the live app loads into the phone frame once it's near the screen.
// On phones the frame is hidden and never loads (the screens and the button show instead).
const device = document.querySelector('[data-proto]')
if (device && matchMedia('(min-width: 900px)').matches) {
  const load = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      load.disconnect()
      const frame = document.createElement('iframe')
      frame.src = device.dataset.src
      frame.title = 'Nudge prototype'
      frame.loading = 'lazy'
      device.append(frame)
    },
    { rootMargin: '400px 0px' },
  )
  load.observe(device)
}

// The reel at the top (same behaviour as the Replix case study): plays while on screen and the tab is
// visible, pauses otherwise, with a pause / play button. With reduced motion it waits for a press. The
// poster stays underneath until the video is really playing.
const reelFig = document.querySelector('[data-reel]')
if (reelFig) {
  const video = reelFig.querySelector('video')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>'
  const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor"/></svg>'
  let userPaused = reduced
  let inView = false
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'clip-toggle'
  reelFig.append(btn)
  const label = () => {
    const playing = !video.paused
    btn.innerHTML = playing ? PAUSE : PLAY
    btn.setAttribute('aria-label', playing ? 'Pause the film' : 'Play the film')
  }
  label()
  const start = () => {
    if (video.preload !== 'auto') { video.preload = 'auto'; video.load() }
    video.play()?.catch(label)
  }
  const sync = () => {
    if (inView && !userPaused && !document.hidden) start()
    else if (!video.paused) video.pause()
  }
  video.addEventListener('playing', () => { reelFig.classList.add('playing'); label() })
  video.addEventListener('pause', label)
  btn.addEventListener('click', () => {
    userPaused = !video.paused
    if (userPaused) video.pause()
    else start()
  })
  document.addEventListener('visibilitychange', sync)
  // Start after load, so the video never competes with the first paint.
  addEventListener('load', () => {
    new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; sync() }, { threshold: 0.25 }).observe(reelFig)
  })
}

// Wireframe carousel: previous / next move by about one screenful; the buttons dim at the ends.
document.querySelectorAll('[data-carousel]').forEach((car) => {
  const track = car.querySelector('.car-track')
  const prev = car.querySelector('.car-prev')
  const next = car.querySelector('.car-next')
  const step = () => Math.max(track.clientWidth * 0.8, 240)
  const update = () => {
    prev.disabled = track.scrollLeft <= 2
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2
  }
  prev.addEventListener('click', () => track.scrollBy({ left: -step() }))
  next.addEventListener('click', () => track.scrollBy({ left: step() }))
  track.addEventListener('scroll', update, { passive: true })
  addEventListener('resize', update)
  addEventListener('load', () => { track.scrollLeft = 0; update() })
  update()
})
