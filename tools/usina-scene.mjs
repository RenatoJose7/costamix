import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const scene = new T.Scene()
const model = new T.Group()
scene.add(model)
let seed = 18439
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const paint = (color, roughness = .86, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
const canvas = (size = 512) => Object.assign(document.createElement('canvas'), { width: size, height: size })

function surface(color, kind) {
  const sheet = canvas(), rough = canvas()
  const ctx = sheet.getContext('2d'), rc = rough.getContext('2d')
  const rgb = color.match(/../g).map(hex => parseInt(hex, 16))
  const pixels = ctx.createImageData(512, 512)
  const aggregate = kind === 'gravel'
  const enamel = kind === 'paint'
  for (let i = 0; i < pixels.data.length; i += 4) {
    const fleck = (random() - .5) * (aggregate ? 105 : enamel ? 17 : 33)
    for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] = rgb[channel] + fleck
    pixels.data[i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  rc.fillStyle = '#ddd'
  rc.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 180; i++) {
    const x = random() * 512, y = random() * 512, radius = 4 + random() * 55
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
    const warm = random() >= .64
    gradient.addColorStop(0, enamel ? (warm ? '#d3be9119' : '#111c161c') : (warm ? '#d3be9141' : '#111c1642'))
    gradient.addColorStop(1, '#20271900')
    ctx.fillStyle = gradient
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  if (kind === 'yard') {
    for (const [x, y, w, h] of [[324,295,107,32], [231,341,44,13], [191,161,58,19], [400,215,50,35], [152,285,93,22]]) {
      const patch = new Path2D()
      for (let i = 0; i < 52; i++) {
        const angle = i * Math.PI / 26
        const edge = 1 + .12 * Math.sin(angle * 7) + random() * .18
        const px = x + Math.cos(angle) * w * edge, py = y + Math.sin(angle) * h * edge
        if (i === 0) patch.moveTo(px, py)
        else patch.lineTo(px, py)
      }
      patch.closePath()
      ctx.fillStyle = '#172e2c9c'; ctx.fill(patch)
      rc.fillStyle = '#202020'; rc.fill(patch)
    }
    for (let i = 0; i < 18; i++) {
      ctx.beginPath()
      let x = random() * 512, y = random() * 512
      ctx.moveTo(x, y)
      for (let j=0;j<8;j++) { x += 9 - random()*18; y += random()*13; ctx.lineTo(x,y) }
      ctx.strokeStyle = '#1e241c68'; ctx.lineWidth = .8; ctx.stroke()
    }
  }
  if (kind === 'metal') for (let i = 0; i < 120; i++) {
    ctx.fillStyle = i % 4 ? '#292d2540' : '#e8e7c97a'
    ctx.fillRect(random()*512, random()*512, 1 + random()*4, 2 + random()*45)
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: aggregate ? .11 : enamel ? .008 : .027,
    roughness: enamel ? .34 : kind === 'metal' ? .53 : .92,
    roughnessMap: kind === 'yard' ? new T.CanvasTexture(rough) : null,
    metalness: enamel ? .12 : kind === 'metal' ? .26 : 0,
  })
}

const asphalt = surface('71796f','yard'), concrete = surface('a8a894','concrete')
const soil = surface('48453a','gravel'), edge = surface('676654','concrete')
const enamel = surface('e9ede1','paint')
const apron = surface('a0a396','yard')
const white = surface('e3e8db','metal'), lime = paint('#98c92b', .42, .24)
const steel = surface('64746b','metal'), blue = surface('35595c','metal')
const glass = paint('#213e43', .18, .46), tire = paint('#222824', .94)
const ochre = paint('#d69531', .51, .2), line = paint('#c5bf9a')
const sand = surface('a99777','gravel'), gravel = surface('7c8277','gravel')
const black = paint('#252e2a'), silver = paint('#aab7ae', .37, .5)
const warning = paint('#c5a03c', .59), rust = paint('#624435')
const red = paint('#a6412e',.38)
const lamp = new T.MeshStandardMaterial({ color: '#fff5cf', emissive: '#f2b86a', emissiveIntensity: .8 })

function mesh(geometry, material, x, y, z, parent = model) {
  const item = new T.Mesh(geometry, material)
  item.position.set(x, y, z)
  item.receiveShadow = !material.transparent
  item.castShadow = !material.transparent
  parent.add(item)
  return item
}
function box(x, y, z, w, h, d, material, parent) {
  return mesh(new T.BoxGeometry(w, h, d), material, x, y, z, parent)
}
function rounded(x, y, z, w, h, d, radius, material, parent) {
  return mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material, x, y, z, parent)
}
function tube(x, y, z, top, bottom, h, material, parent, sides = 20) {
  return mesh(new T.CylinderGeometry(top, bottom, h, sides), material, x, y, z, parent)
}
function beam(from, to, radius, material) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to)
  const midpoint = a.clone().lerp(b, .5)
  const bar = tube(...midpoint, radius, radius, a.distanceTo(b), material, model, 5)
  bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
}
function island(top, bottom, height, y, material) {
  const outline = [[-6.74,-3.84],[-5.85,-4.61],[-.8,-4.76],[4.97,-4.73],[6.65,-4.1],[6.89,1.94],[6.62,3.54],[5.63,4.74],[-2.5,4.68],[-5.62,4.46],[-6.79,3.68]]
  const vertices = [], uv = [], indices = []
  for (const [i, point] of outline.entries()) {
    const next = outline[(i + 1) % outline.length]
    const index = vertices.length / 3
    const [x,z] = point, [nx,nz] = next
    vertices.push(x*top,height/2,z*top,nx*top,height/2,nz*top,x*bottom,-height/2,z*bottom,nx*bottom,-height/2,nz*bottom)
    uv.push(0,1,1,1,0,0,1,0)
    indices.push(index,index+1,index+2,index+1,index+3,index+2)
    const cap = vertices.length / 3
    vertices.push(0,height/2,0,nx*top,height/2,nz*top,x*top,height/2,z*top)
    uv.push(.5,.5,.5+nx/14,.5+nz/10,.5+x/14,.5+z/10)
    indices.push(cap,cap+1,cap+2)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  mesh(geometry, material, 0, y, 0)
}
island(1, 1, .16, -.08, asphalt)
island(1, .965, .24, -.28, concrete)
island(.965, .835, .73, -.765, soil)
island(.835, .67, .49, -1.375, edge)
island(.67, .43, .36, -1.8, soil)

// Galpão, cabine de controle e piso de carregamento.
box(-3.15, .08, -2.73, 6.2, .16, 3.5, concrete)
box(-3.8, 1.05, -2.75, 4.4, 2, 2.7, concrete)
const roof = box(-3.8, 2.15, -2.75, 4.65, .23, 2.96, blue)
roof.rotation.x = -.065
for (let x = -5.95; x < -1.55; x += .22) box(x, 2.29, -2.75, .035, .035, 2.92, steel).rotation.x = -.065
for (const x of [-5.1, -3.8, -2.5]) box(x, 1.52, -1.39, .86, .55, .03, glass)
box(-3.78, .48, -1.38, 1.3, .95, .05, steel)
box(.7, .08, -1, 4.5, .16, 4.9, apron)
box(2.19, 1.12, -.49, 1.44, 1.08, 1.12, white)
box(2.19, 1.36, .08, 1.07, .34, .035, glass)
box(2.19, 1.73, -.49, 1.57, .14, 1.25, blue)
for (const x of [1.64, 2.74]) for (const z of [-.91, -.08]) box(x, .32, z, .1, .61, .1, steel)

// Silo branco com faixa verde, estrutura de dosagem, travessas e calha.
const sx = .38, sz = -1.57
tube(sx, 4.27, sz, .7, .7, 2.85, white)
tube(sx, 3.15, sz, .708, .708, .42, lime)
tube(sx, 2.57, sz, .7, .18, .62, steel)
tube(sx, 5.79, sz, .34, .7, .19, white)
tube(sx, 5.96, sz, .12, .12, .22, steel)
for (const x of [-.63, 1.39]) for (const z of [-2.6, -.55]) {
  box(x, 1.26, z, .13, 2.48, .13, steel)
  box(x, .13, z, .36, .12, .36, concrete)
}
for (const z of [-2.6, -.55]) {
  beam([-.63, .55, z], [1.39, 2.46, z], .048, steel)
  beam([-.63, 2.46, z], [1.39, 2.46, z], .08, steel)
}
for (const x of [-.63, 1.39]) {
  beam([x, .7, -2.6], [x, 2.45, -.55], .047, steel)
  beam([x, 2.45, -2.6], [x, 2.45, -.55], .065, steel)
}
beam([sx, 2.48, sz], [sx, 1.95, -.75], .17, steel)
for (const x of [sx + .6, sx + .87]) beam([x, 2.37, sz + .6], [x, 5.67, sz + .6], .022, steel)
for (let y = 2.5; y < 5.7; y += .19) beam([sx + .6,y,sz + .6], [sx + .87,y,sz + .6], .017, steel)

// Baias de agregados e pá-carregadeira.
for (const x of [3.05, 4.7, 6.35]) box(x, .34, -2.85, .13, .68, 2.75, concrete)
box(4.7, .34, -4.17, 3.4, .68, .15, concrete)
for (const [x, material] of [[3.86, sand], [5.52, gravel]]) {
  const geometry = new T.SphereGeometry(1, 34, 18, 0, Math.PI * 2, 0, Math.PI / 2)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const a = position.getX(i), b = position.getY(i), c = position.getZ(i)
    const uneven = 1 + .055 * Math.sin(a*17+c*12) * Math.cos(b*35)
    position.setXYZ(i,a*uneven,b*uneven,c*uneven)
  }
  geometry.computeVertexNormals()
  const pile = mesh(geometry, material, x, .04, -2.99)
  pile.scale.set(.73, .77, 1.24)
  for (let i=0;i<58;i++) {
    const a=random()*Math.PI*2, distance=.42+random()*.55
    const chip=mesh(new T.DodecahedronGeometry(.025+random()*.065,0),material,x+Math.cos(a)*distance*.75,.054,-2.99+Math.sin(a)*distance*1.39)
    chip.rotation.set(random()*3,random()*3,random()*3)
  }
}
const loader = new T.Group()
loader.position.set(4.7, 0, -.08)
loader.rotation.y = .4
model.add(loader)
box(0,.44,0, .74,.28,1.15, ochre,loader)
box(0,.76,.14, .45,.48,.43, glass,loader)
box(0,1.02,.14, .53,.08,.5, ochre,loader)
box(0,.28,.79, .87,.27,.4, steel,loader)
for (const x of [-.43,.43]) for (const z of [-.38,.43])
  tube(x,.24,z,.235,.235,.15,tire,loader,12).rotation.z = Math.PI/2

function signTexture(text, color, size = 82) {
  const sheet = canvas(512), ctx = sheet.getContext('2d')
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '900 ' + size + 'px Arial'
  ctx.fillText(text,256,268,490)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
}
function mixer(x, z, angle) {
  const truck = new T.Group()
  truck.position.set(x, 0, z)
  truck.rotation.y = angle
  model.add(truck)
  box(0,.36,0, .93,.18,2.55,steel,truck)
  rounded(0,.76,.88, .95,.77,.78,.09,enamel,truck)
  rounded(0,.48,1.25,.98,.20,.14,.04,lime,truck)
  box(0,.67,1.275,.56,.18,.015,black,truck)
  for (let row=0;row<4;row++) box(0,.61+row*.033,1.287,.49,.009,.008,silver,truck)
  box(0,.435,1.335,.2,.055,.012,white,truck)
  for (const side of [-1,1]) {
    box(side*.365,.56,1.317,.13,.077,.03,lamp,truck)
    rounded(side*.475,.886,.97,.025,.26,.47,.01,glass,truck)
    box(side*.478,.865,.91,.028,.033,.035,black,truck)
    box(side*.542,.931,1.107,.15,.022,.028,steel,truck)
    rounded(side*.614,.918,1.11,.056,.18,.045,.02,black,truck)
    box(side*.38,.42,.75,.22,.045,.39,silver,truck)
    tube(side*.43,.44,-.06,.093,.093,.43,silver,truck).rotation.x=Math.PI/2
    box(side*.37,.43,-1.29,.11,.075,.025,red,truck)
  }
  box(0,.9,1.28, .75,.29,.026,glass,truck)
  box(0,.53,1.29, .97,.15,.08,lime,truck)
  const drum = mesh(new T.LatheGeometry([
    new T.Vector2(0,-.85), new T.Vector2(.29,-.83), new T.Vector2(.55,-.34),
    new T.Vector2(.57,.24), new T.Vector2(.36,.65), new T.Vector2(0,.66)
  ], 40), enamel, 0, .9,-.43,truck)
  drum.rotation.x = Math.PI/2 + .14
  const panel = mesh(new T.LatheGeometry([
    new T.Vector2(.516,-.42),new T.Vector2(.557,-.31),new T.Vector2(.568,.05),new T.Vector2(.573,.24)
  ],48, .16, Math.PI*1.76), lime, 0,.9,-.43,truck)
  panel.rotation.copy(drum.rotation)
  const name = signTexture('COSTA MIX','#f0f5de')
  const decal = mesh(new T.PlaneGeometry(.78,.19),name,.547,.98,-.46,truck)
  decal.rotation.y = Math.PI/2
  const opposite = mesh(new T.PlaneGeometry(.78,.19),name,-.547,.98,-.46,truck)
  opposite.rotation.y = -Math.PI/2
  box(0,.6,-1.33, .25,.16,.46,steel,truck).rotation.x = -.45
  for (const side of [-1,1]) for (const axle of [.81,-.57,-.95]) {
    tube(side*.48,.24,axle,.215,.215,.15,tire,truck,14).rotation.z = Math.PI/2
    tube(side*.565,.24,axle,.098,.098,.024,concrete,truck,12).rotation.z = Math.PI/2
  }
}
mixer(1.95,2.03,.57)
mixer(-3.95,.78,-.9)
for (let x=-6; x<5.9; x+=.9) box(x,.013,3.73,.5,.01,.055,line)
for (const x of [-5.88,5.88]) {
  box(x,.013,4.31,.7,.01,.057,lime)
  box(x,.013,4.05,.057,.01,.52,lime)
}

// Equipamentos de processo, passarelas, circulação e detalhes da fachada.
for (const x of [-5.85,-4.57,-3.18,-1.66]) box(x,1.09,-1.365,.085,1.98,.1,steel)
for (const x of [-5.1,-3.8,-2.5]) {
  box(x,1.52,-1.36,.034,.58,.044,silver)
  box(x,1.52,-1.36,.88,.026,.044,silver)
  box(x,1.22,-1.34,.94,.045,.11,concrete)
}
for(let i=0;i<13;i++) box(-3.78,.08+i*.065,-1.345,1.26,.016,.044,silver)
box(-4.71,1.91,-1.291,1.74,.28,.06,black)
mesh(new T.PlaneGeometry(1.54,1.43),signTexture('USINA COSTA MIX','#dcebce',73),-4.71,1.91,-1.253)
for(const x of [-5.66,-2.02]) {
  box(x,1.84,-1.27,.23,.15,.14,black)
  box(x,1.805,-1.186,.18,.055,.022,lamp)
}
box(-5.63,.51,-4.28,1.34,.88,.51,blue)
for(let i=0;i<7;i++) box(-5.63,.21+i*.088,-4.01,1.19,.024,.03,steel)

for (const y of [3.03,3.46,4.14,5.12,5.66]) tube(sx,y,sz,.719,.719,.034,silver,model,48)
tube(sx,5.95,sz,.54,.54,.045,steel)
for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  box(sx+Math.cos(a)*.48,6.14,sz+Math.sin(a)*.48,.029,.43,.029,steel)
}
const crown = mesh(new T.TorusGeometry(.48,.019,8,48),steel,sx,6.34,sz)
crown.rotation.x=Math.PI/2
const siloMark = mesh(new T.PlaneGeometry(1.02,.83),signTexture('COSTA MIX','#2c493a',86),sx+.2,4.81,sz+.72)
siloMark.rotation.y=.26
box(.37,2.51,-.7,2.42,.12,.72,steel)
for(const y of [2.86,3.12]) beam([-.83,y,-.31],[1.56,y,-.31],.024,warning)
for(const x of [-.83,-.19,.42,1,1.56]) beam([x,2.56,-.31],[x,3.12,-.31],.024,warning)
for(let i=0;i<13;i++){
  const y=.13+i*.126
  box(3.05-i*.111,y,.38,.22,.045,.55,steel)
}
for(const z of [.08,.68]) {
  beam([3.13,.18,z],[1.62,1.72,z],.045,steel)
  beam([3.13,.53,z],[1.62,2.08,z],.025,warning)
}
for(const [x,y] of [[3.06,.25],[2.46,.88],[1.75,1.59]]) beam([x,y,.68],[x,y+.38,.68],.023,warning)

const beltStart = new T.Vector3(4.15,.72,-2.64)
const beltEnd = new T.Vector3(1.02,2.4,-2.22)
const beltCenter = beltStart.clone().lerp(beltEnd,.5)
const beltDirection = beltEnd.clone().sub(beltStart)
const conveyor = new T.Group()
conveyor.position.copy(beltCenter)
conveyor.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),beltDirection.clone().normalize())
model.add(conveyor)
const beltLength = beltDirection.length()
box(0,0,0,beltLength,.11,.55,tire,conveyor)
for(const z of [-.3,.3]) {
  box(0,-.07,z,beltLength,.22,.056,steel,conveyor)
  box(0,.035,z,beltLength,.045,.066,silver,conveyor)
}
for(let x=-beltLength/2+.12;x<beltLength/2;x+=.19) box(x,.064,0,.036,.015,.5,black,conveyor)
box(4.14,.48,-2.65,.72,.73,.75,steel)
box(4.14,.87,-2.65,.84,.29,.86,steel)
for(const x of [2.32,3.25]) {
  const p=beltStart.clone().lerp(beltEnd,(4.15-x)/3.13)
  for(const z of [p.z-.26,p.z+.26]) beam([x,0,z],[x,p.y-.14,z],.047,steel)
}

for(const x of [-5.35,-4.72,-4.09,3.58,4.5,5.45]) {
  const z=x<0?1.03:3.64
  tube(x,.235,z,.044,.044,.45,warning,model,12)
  tube(x,.29,z,.048,.048,.062,black,model,12)
  tube(x,.08,z,.081,.081,.051,concrete,model,12)
}
for(const [x,z] of [[-5.92,2.32],[5.71,1.98]]) {
  tube(x,1.17,z,.037,.062,2.32,steel)
  box(x+.13,2.31,z,.33,.075,.1,steel)
  box(x+.237,2.263,z,.14,.028,.093,lamp)
}
for(let x=-5.37;x<-4.46;x+=.18) box(x,.016,3.01,.105,.013,.61,line)
for(const [x,z] of [[-1.45,2.64],[2.15,3.54],[5.73,1.39]]) {
  box(x,.017,z,.45,.02,.2,black)
  for(let i=-2;i<=2;i++) box(x+i*.079,.03,z,.016,.008,.19,steel)
}
for(const [x,z] of [[-5.67,-.61],[-4.9,-.62],[2.84,-3.64]]) {
  box(x,.061,z,.46,.12,.51,rust)
  for(let i=-2;i<=2;i++) box(x+i*.102,.146,z,.077,.055,.51,edge)
  box(x,.31,z,.35,.28,.37,concrete)
}
for(const side of [-1,1]) {
  rounded(side*.38,.4,.48,.13,.16,.67,.05,ochre,loader).rotation.x=-.25
  tube(side*.38,.58,.44,.035,.035,.45,silver,loader).rotation.x=1.2
  for(const z of [-.38,.43]) tube(side*.513,.24,z,.11,.11,.028,ochre,loader,16).rotation.z=Math.PI/2
}

scene.add(new T.HemisphereLight('#c6dcdf', '#7a6e57', 1.35))
const light = new T.DirectionalLight('#ffedd1', 3.0)
light.position.set(-8, 13, 7)
light.castShadow = true
light.shadow.mapSize.set(2048, 2048)
light.shadow.radius = 3
Object.assign(light.shadow.camera, {left:-11,right:11,top:11,bottom:-11,near:1,far:38})
light.shadow.normalBias = .032
scene.add(light)

const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.setSize(960, 600)
const environment = new RoomEnvironment()
const pmrem = new T.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(environment, .12).texture
scene.environmentIntensity = .64
environment.dispose()
pmrem.dispose()
const rim = new T.DirectionalLight('#aed7ee', 1.8)
rim.position.set(7, 5, -9)
scene.add(rim)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
const camera = new T.OrthographicCamera(-8.65, 8.65, 5.40625, -5.40625, .1, 100)
camera.position.set(11, 10.8, 17)
camera.lookAt(0, 1.76, 0)
window.usinaFrame = progress => {
  model.rotation.y = .22 - progress * .72
  renderer.render(scene, camera)
  return renderer.domElement.toDataURL().split(',')[1]
}
