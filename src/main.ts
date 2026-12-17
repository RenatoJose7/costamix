import { forms } from './forms'
import { renderer, type Controller } from './renderer'
const el = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!
const journey = el('#journey'),
  stage = el('.stage'),
  display = el('.display'),
  poster = el<HTMLImageElement>('.poster')
let canvas = el<HTMLCanvasElement>('canvas')
const mask = el('.loading')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const nav = el('#nav'),
  menu = el('.hamb')
function toggle(open: boolean) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu')
  nav.classList.toggle('open', open)
  el('main').inert = open
  el('footer').inert = open
  if (open) nav.querySelector('a')!.focus()
}
menu.onclick = () => toggle(!nav.classList.contains('open'))
nav.onclick = () => toggle(false)
el('header .quote').addEventListener('click', () => toggle(false))
el('.logo').addEventListener('click', () => toggle(false))
matchMedia('(max-width:880px)').addEventListener('change', () => toggle(false))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggle(false)
    menu.focus()
  }
})
forms()
const photos = el('.photos'),
  list = Array.from(photos.querySelectorAll('img'))
let current = 0
function photo(n: number) {
  if (list.every((image) => image.hidden)) {
    photos.hidden = true
    el('.gallery-nav').hidden = true
    return
  }
  const step = n < current ? -1 : 1
  current = (n + list.length) % list.length
  while (list[current].hidden) current = (current + step + list.length) % list.length
  list[current].loading = 'eager'
  list.forEach((img, i) => {
    img.classList.toggle('current', i === current)
    img.setAttribute('aria-hidden', String(i !== current))
  })
  const available = list.filter((image) => !image.hidden)
  el('.gallery-nav span').textContent =
    '0' + (available.indexOf(list[current]) + 1) + ' / 0' + available.length
}
list.forEach((image) =>
  image.addEventListener('error', () => {
    image.hidden = true
    if (image === list[current]) photo(current + 1)
  }),
)
const galleryObserver = new IntersectionObserver(
  (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    for (const image of list) image.src = image.dataset.src!
    galleryObserver.disconnect()
  },
  { rootMargin: '75% 0px' },
)
galleryObserver.observe(photos)
photo(0)
el('.gallery-nav .next').onclick = () => photo(current + 1)
el('.gallery-nav .prev').onclick = () => photo(current - 1)
let startX = 0
photos.onpointerdown = (e) => {
  photos.setPointerCapture(e.pointerId)
  startX = e.clientX
}
photos.ondragstart = () => false
photos.onpointerup = (e) => {
  if (Math.abs(e.clientX - startX) > 40) photo(current + Math.sign(startX - e.clientX))
}

let model:Controller|undefined,interactive=false
const orbit=el('.orbit'), spin=el('.spin'), edge=el('.edge'), terrain=el('.terrain'), title=el('h1')
const pose:import('./renderer').Pose=[0,0,0,0]
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const smooth=(x:number)=>{const u=clamp(x);return u*u*(3-2*u)}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
let rotation=0,target=0,pitch=0,tilt=0,frame=0,last=0
let w=0,h=0,portrait=false,unit=0,serviceY=0,plantY=0
let progress=0,visual=0,refine=0,force=true,active=true
let entering=document.documentElement.classList.contains('entering') && scrollY===0
let start=0
function paint(now:number){
  frame=0
  if(!active||document.hidden)return
  const dt=Math.max(0,now-last)
  last=now
  const blend=1-Math.exp(-Math.min(dt,80)/65)
  rotation+=(target-rotation)*blend
  pitch+=(tilt-pitch)*blend
  if(Math.abs(rotation-target)<.0006) rotation=target
  if(Math.abs(pitch-tilt)<.0006) pitch=tilt
  visual=Math.abs(visual-progress)>.42||motion.matches?progress:lerp(visual,progress,1-Math.exp(-Math.min(dt,80)/46))
  if(Math.abs(progress-visual)<.00035)visual=progress
  // O deslocamento horizontal continua no compositor mesmo se um quadro da GPU atrasar.
  const remaining=entering?(start?1-clamp((now-start)/1580):1):0
  if(remaining===0)entering=false
  const incoming=remaining*remaining*(1.56-.56*remaining)*(1-smooth(visual*2.15))
  const outgoing=smooth((visual-2)/.39)
  const t=Math.min(2,visual)
  const move=smooth(t),turn=smooth(t-1)
  const angle=rotation%(Math.PI*2)
  const span=lerp(lerp(unit*(1-.113*Math.abs(Math.sin(angle))),portrait?Math.min(w*1.49,h*.96):Math.min(w*1.14,h*1.96),move),portrait?Math.min(w*.88,h*.73):Math.min(w*.51,h*.84),turn)
  const cx=lerp(lerp(.5*w+.05*span*Math.cos(angle),(portrait?.46:.736)*w,move),(portrait?.49:.276)*w,turn)
  const cy=lerp(lerp(portrait?Math.max(.49*h,.325*h+.2*w):.553*h,(portrait?.696:.5)*h,move),(portrait?.748:.535)*h,turn)
  const travel=incoming*(w-cx+span*.62)-outgoing*(cx+span*.68)
  const x=cx+travel, y=cy-Math.max(0,progress-2)*h*(portrait?1:.7)
  const transform=`translate3d(${x-.66*unit}px,${y-.4*unit}px,0) scale(${span/unit})`
  if(interactive)canvas.style.transform=transform
  else poster.style.transform=transform
  const roll= -travel/(span*.55/8.71)
  const moving=visual!==progress||pitch!==tilt||rotation!==target||(entering&&start>0)
  const orbitAngle=angle>Math.PI?angle-2*Math.PI:angle< -Math.PI?angle+2*Math.PI:angle
  if(model&&outgoing<1&&incoming<1&&(force||pose[0]!==t||pose[1]!==orbitAngle||pose[2]!==pitch||pose[3]!==roll)){
    pose[0]=t;pose[1]=orbitAngle;pose[2]=pitch;pose[3]=roll
    model.draw(pose,span,false)
    force=false
    clearTimeout(refine)
    refine=window.setTimeout(()=>{
      if(active&&!frame&&!document.hidden&&progress<2.39)model?.draw(pose,span,true)
    },125)
  }
  if(moving)invalidate()
}
function invalidate(){if(active&&!document.hidden&&!frame)frame=requestAnimationFrame(paint)}
function scroll(){
  const y=window.scrollY
  const wasActive=active
  active=y<serviceY+.55*h
  if(wasActive!==active)stage.style.visibility=active?'visible':'hidden' 
  if(!active){
    if(wasActive)document.body.classList.add('away')
    force=true;entering=false;visual=progress=2.55;return
  }
  progress=Math.max(0,y<plantY?y/plantY:y<serviceY?1+(y-plantY)/(serviceY-plantY):2+(y-serviceY)/h)
  if(progress>.5)entering=false
  edge.style.opacity=String(Math.max(0,1-progress*5))
  edge.inert=progress>.23
  orbit.hidden=!interactive||progress>.1
  title.style.transform=`translate3d(0,${-Math.min(1,progress)*h}px,0)`
  document.body.classList.toggle('away',progress>.08)
  if(progress>=1){target=rotation=tilt=pitch=0}
  if(!motion.matches)terrain.style.transform=`translate3d(${-progress*.82}%,${-progress*.71}%,0)`
  invalidate()
}
function fit(){
  w=stage.clientWidth;h=stage.clientHeight
  portrait=w/h<1.02
  journey.classList.toggle('portrait',portrait)
  unit=Math.min(w*.968,h*1.026)
  plantY=el('#usina').offsetTop
  serviceY=el('#servicos').offsetTop
  display.style.setProperty('--stretch',String(w*(portrait?.923:.864)/display.offsetWidth))
  stage.style.setProperty('--span',unit+'px')
  force=true
  scroll()
}
new ResizeObserver(fit).observe(stage)
fit()
document.addEventListener('scroll',scroll,{passive:true})
document.addEventListener('visibilitychange',()=>{force=true;invalidate()})
el('.spin .prev').onclick = () => {
  entering=false
  target -= Math.PI / 3
  invalidate()
}
el('.spin .next').onclick = () => {
  entering=false
  target += Math.PI / 3
  invalidate()
}
el('.spin .reset').onclick = () => {
  target = Math.round(rotation / (2 * Math.PI)) * 2 * Math.PI
  tilt = 0
  invalidate()
}
let down: number | undefined,
  base = 0
orbit.onpointerdown = (e) => {
  orbit.setPointerCapture(e.pointerId)
  down = e.clientX
  base = target
}
orbit.onpointermove = (e) => {
  if (down !== undefined) target = base + ((e.clientX - down) * 5) / orbit.clientWidth
  else if (e.pointerType === 'mouse') tilt = (0.5 - e.offsetY / orbit.offsetHeight) * 0.075
  invalidate()
}
orbit.onlostpointercapture = () => {
  down = undefined
}
orbit.onpointerleave = () => {
  tilt = 0
  invalidate()
}
function fallback() {
  spin.hidden = orbit.hidden = true
  journey.classList.remove('webgl')
  interactive = false
  model?.dispose()
  model = undefined
  const next = canvas.cloneNode(false) as HTMLCanvasElement
  canvas.replaceWith(next)
  canvas = next
  canvas.addEventListener('webglcontextlost', fallback)
  scroll()
}
canvas.addEventListener('webglcontextlost', fallback)
motion.addEventListener('change', () => (motion.matches ? fallback() : enhance()))

// A entrada depende do pôster, textura e fontes. O GLB nunca bloqueia a leitura.
const concrete = new Image()
concrete.src = matchMedia('(max-width: 700px)').matches ? '/concreto-m.webp' : '/concreto.webp'
const assets = [
  el<HTMLImageElement>('.logo img').decode(),
  poster.decode(),
  concrete.decode(),
  document.fonts.load('100px Anton'),
  document.fonts.load('750 16px "Manrope Variable"'),
]
let count = 0

function done() {
  count++
  el('.track i').style.transform = 'scaleX(' + count / assets.length + ')'
  el('.loading span').textContent = Math.round((100 * count) / assets.length) + '%'
}
Promise.all(assets.map((asset) => asset.then(done, done))).then(() => {
  fit()
  if (!entering || motion.matches) mask.hidden = true
  const closeLoader = () => {
    mask.hidden = true
  }
  mask.onanimationend = closeLoader
  mask.addEventListener("animationcancel", closeLoader, {once:true})
  start = performance.now()
  document.body.classList.add('ready')
  invalidate()
})
async function enhance() {
  if (motion.matches || !window.WebGL2RenderingContext) return
  try {
    const response = await fetch('/betoneira.glb')
    if (!response.ok) throw new Error('GLB indisponível')
    const bytes = await response.arrayBuffer()
    if (motion.matches) return
    model = await renderer(
      canvas,
      bytes,
      () => {
        if (!model) return
        canvas.style.transform=poster.style.transform
        interactive = true
        force=true
        spin.hidden = false
        journey.classList.add('webgl')
        scroll()
      },
      fallback,
    )
    force=true
    model.draw(pose,unit,true)
  } catch (error) {
    console.warn('Usando a imagem da betoneira.', error)
    fallback()
  }
}
const visible = new IntersectionObserver((entries) => {
  if (entries.some((entry) => entry.isIntersecting)) {
    visible.disconnect()
    void enhance()
  }
})
visible.observe(journey)
