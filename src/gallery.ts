export function setupGallery(section: HTMLElement, motion: MediaQueryList) {
  const stage = section.querySelector<HTMLElement>('.gallery-stage')!
  const viewport = section.querySelector<HTMLElement>('.gallery-viewport')!
  const track = section.querySelector<HTMLElement>('.gallery-track')!
  const nav = section.querySelector<HTMLElement>('.gallery-nav')!
  const previous = nav.querySelector<HTMLButtonElement>('.prev')!
  const next = nav.querySelector<HTMLButtonElement>('.next')!
  const counter = nav.querySelector<HTMLElement>('span')!
  const figures = Array.from(track.querySelectorAll('figure'))
  let stops = [0]
  let current = 0
  let travel = 0
  let pinned = false
  let frame = 0

  function update() {
    if (pinned) {
      const distance = Math.max(0, Math.min(travel, -section.getBoundingClientRect().top))
      if (Math.abs(viewport.scrollLeft - distance) >= 1) viewport.scrollLeft = distance
    }
    const distance = viewport.scrollLeft
    current = stops.reduce((nearest, stop, index) =>
      Math.abs(stop - distance) < Math.abs(stops[nearest] - distance) ? index : nearest, 0)
    const position = String(current + 1).padStart(2, '0')
    const count = String(stops.length).padStart(2, '0')
    const label = position + ' / ' + count
    if (counter.textContent === label) return
    counter.textContent = label
    previous.setAttribute('aria-disabled', String(current === 0))
    next.setAttribute('aria-disabled', String(current === stops.length - 1))
  }

  function measure() {
    const visible = figures.filter((figure) => !figure.hidden)
    travel = viewport.scrollWidth - viewport.clientWidth
    nav.hidden = travel <= 1 || visible.length < 2
    pinned = !nav.hidden && !motion.matches && stage.offsetHeight <= window.innerHeight + 1
    section.classList.toggle('is-pinned', pinned)
    section.style.setProperty('--gallery-travel', travel + 'px')

    // Distribui as paradas pelos centros das fotos, com a primeira e a última
    // alinhadas às extremidades da faixa.
    const centers = visible.map((figure) => figure.offsetLeft + figure.offsetWidth / 2)
    const span = centers.at(-1)! - centers[0]
    stops = nav.hidden ? [0] : centers.map((center) => travel * (center - centers[0]) / span)
    update()
  }

  function move(step: number) {
    const position = stops[current + step]
    if (position === undefined) return
    if (pinned) {
      const top = window.scrollY + section.getBoundingClientRect().top + position
      window.scrollTo({ top, behavior: 'instant' })
    } else {
      viewport.scrollLeft = position
    }
    update()
  }

  function queueUpdate() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      update()
    })
  }

  previous.onclick = () => move(-1)
  next.onclick = () => move(1)
  viewport.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    move(event.key === 'ArrowLeft' ? -1 : 1)
  })
  window.addEventListener('scroll', queueUpdate, { passive: true })
  viewport.addEventListener('scroll', queueUpdate, { passive: true })
  window.addEventListener('resize', measure)
  motion.addEventListener('change', measure)
  const observer = new ResizeObserver(measure)
  observer.observe(stage)
  observer.observe(track)
  for (const figure of figures) {
    const image = figure.querySelector('img')!
    const hide = () => { figure.hidden = true }
    image.addEventListener('error', hide)
    if (image.complete && !image.naturalWidth) hide()
  }
  measure()
}
