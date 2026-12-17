import * as T from 'three'

const scene = new T.Scene()
const model = new T.Group()
scene.add(model)
const paint = (color, roughness = .86) => new T.MeshStandardMaterial({ color, roughness })
const asphalt = paint('#646b64'), concrete = paint('#cccbb4'), soil = paint('#333a33')
const edge = paint('#585d4c'), white = paint('#eceee0'), lime = paint('#a5cf34')
const steel = paint('#536360'), blue = paint('#437778'), glass = paint('#263e42', .25)
const tire = paint('#252925'), ochre = paint('#edac38'), line = paint('#d8d5af')
const sand = paint('#b29c77'), gravel = paint('#838880')

function mesh(geometry, material, x, y, z, parent = model) {
  const item = new T.Mesh(geometry, material)
  item.position.set(x, y, z)
  item.castShadow = true
  item.receiveShadow = true
  parent.add(item)
  return item
}
function box(x, y, z, w, h, d, material, parent) {
  return mesh(new T.BoxGeometry(w, h, d), material, x, y, z, parent)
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
  const geometry = new T.CylinderGeometry(top, bottom, height, 4)
  geometry.rotateY(Math.PI / 4)
  geometry.scale(Math.SQRT2, 1, Math.SQRT2 * .71)
  mesh(geometry, material, 0, y, 0)
}
island(6.8, 6.8, .18, -.09, asphalt)
island(6.8, 6.2, .55, -.455, edge)
island(6.2, 4.8, 1.1, -1.28, soil)
island(4.8, 3.45, .45, -2.055, edge)

// Galpão, cabine de controle e piso de carregamento.
box(-3.15, .08, -2.73, 6.2, .16, 3.5, concrete)
box(-3.8, 1.05, -2.75, 4.4, 2, 2.7, concrete)
const roof = box(-3.8, 2.15, -2.75, 4.65, .23, 2.96, blue)
roof.rotation.x = -.065
for (let x = -5.95; x < -1.55; x += .22) box(x, 2.29, -2.75, .035, .035, 2.92, steel).rotation.x = -.065
for (const x of [-5.1, -3.8, -2.5]) box(x, 1.52, -1.39, .86, .55, .03, glass)
box(-3.78, .48, -1.38, 1.3, .95, .05, steel)
box(.7, .08, -1, 4.5, .16, 4.9, concrete)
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
  const pile = mesh(new T.IcosahedronGeometry(1, 0), material, x, .23, -2.96)
  pile.scale.set(.81, .8, 1.12)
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

function mixer(x, z, angle) {
  const truck = new T.Group()
  truck.position.set(x, 0, z)
  truck.rotation.y = angle
  model.add(truck)
  box(0,.36,0, .93,.18,2.55,steel,truck)
  box(0,.74,.88, .95,.73,.78,white,truck)
  box(0,.9,1.28, .75,.29,.026,glass,truck)
  box(0,.53,1.29, .97,.15,.08,lime,truck)
  const drum = mesh(new T.LatheGeometry([
    new T.Vector2(0,-.85), new T.Vector2(.29,-.83), new T.Vector2(.55,-.34),
    new T.Vector2(.57,.24), new T.Vector2(.36,.65), new T.Vector2(0,.66)
  ], 24), white, 0, .9,-.43,truck)
  drum.rotation.x = Math.PI/2 + .14
  tube(0,.91,-.48,.566,.567,.28,lime,truck,24).rotation.x = drum.rotation.x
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

scene.add(new T.HemisphereLight('#f3f6df', '#596851', 2.25))
const light = new T.DirectionalLight('#fff2d3', 3.15)
light.position.set(-8, 14, 9)
light.castShadow = true
light.shadow.mapSize.set(1024, 1024)
Object.assign(light.shadow.camera, {left:-11,right:11,top:11,bottom:-11,near:1,far:38})
light.shadow.normalBias = .032
scene.add(light)

const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.setSize(800, 500)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.13
const camera = new T.OrthographicCamera(-9.05, 9.05, 5.65625, -5.65625, .1, 100)
camera.position.set(10, 10, 17)
camera.lookAt(0, 1.28, 0)
window.usinaFrame = progress => {
  model.rotation.y = .12 - progress * .75
  renderer.render(scene, camera)
  return renderer.domElement.toDataURL().split(',')[1]
}
