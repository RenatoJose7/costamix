// Procedural mineral texture and contour field. Rasterize once, no noise pass at runtime.
import sharp from 'sharp'
let seed = 18734
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const field = Array.from({ length: 65536 }, rnd)
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y)
  let u = x - i,
    v = y - j
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const a = (i + 256 * j) & 65535
  return (
    (field[a] * (1 - u) + field[(a + 1) & 65535] * u) * (1 - v) +
    (field[(a + 256) & 65535] * (1 - u) + field[(a + 257) & 65535] * u) * v -
    0.5
  )
}
const w = 1920,
  h = 1200
let data = Buffer.alloc(w * h)
for (let j = 0; j < h; j++)
  for (let i = 0; i < w; i++) {
    const x = i / w,
      y = j / h,
      k = i + j * w,
      floor = Math.max(0, y - 0.48)
    const X = i + 60 * noise(i / 210, j / 210),
      Y = j + 30 * noise(i / 230, j / 230)
    const porous = noise(X / 3.8, Y / 3.8)
    const g =
      (rnd() + rnd() - 1) * 10 +
      7 * porous +
      6 * noise(X / 16, Y / 16) +
      5 * noise(X / 57, Y / 57) +
      12 * noise(X / 181, Y / 181)
    const light =
      239 + 8 * Math.sin(3.7 * x + 0.51) * Math.sin(4 * y + 0.2) - 12 * (x - 0.36) ** 2 - 17 * floor
    const pits = Math.max(0, porous - 0.285) * 145 + (rnd() > 0.995 ? rnd() * 64 : 0)
    const aggregate = (noise(i / 17, j / 2.3) * 12 + noise(i / 116, j / 7) * 12 - 25) * floor * 1.9
    data[k] = Math.min(255, light + g + aggregate - pits)
  }
await sharp(data, { raw: { width: w, height: h, channels: 1 } })
  .webp({ quality: 79 })
  .toFile('public/concreto.webp')
const { writeFileSync } = await import('node:fs')
const contours = Array.from({ length: 18 }, (_, i) => {
  const r = i * 14
  return `<path d="M-80 ${336 - r} C${318 + r} ${380 - r * 1.14} ${-130 + r} ${603 - r} ${194 + r} ${619 - r * 0.42} S${291 + r * 0.9} ${921 - r * 0.38} ${460 + r * 1.7} 1050
 M${1252 - r * 1.6} -80 C${1586 - r * 2} ${79 + r * 1.1} ${1038 - r * 1.02} ${303 + r * 0.07} ${1443 - r * 0.58} ${368 + r * 0.84} S${1497 - r * 1.81} ${763 + r} 1850 ${789 + r * 0.56}"/>`
}).join('')
writeFileSync(
  'public/curvas.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="none"><g fill="none" stroke="#626357" stroke-width="1.2">${contours}</g></svg>`,
)

// Fundir pigmento, pátina e linhas de nível fora do loop de composição.
for(const mobile of [false,true]){
  const width=mobile?800:1920,height=mobile?1420:1200
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1600 1000" preserveAspectRatio="none">
  <defs><linearGradient id="fade" x1="0" x2="0.07" y1="0" y2="1">
  <stop offset="0" stop-color="#626357" stop-opacity="0"/><stop offset=".21" stop-color="#626357" stop-opacity=".18"/>
  <stop offset=".55" stop-color="#626357" stop-opacity=".18"/><stop offset=".9" stop-color="#626357" stop-opacity="0"/></linearGradient></defs>
  <g fill="none" stroke="url(#fade)" stroke-width="${mobile?2.3:1.25}" transform="translate(-80,-50) scale(1.1)">${contours}</g></svg>`)
  const {data:pixels,info}=await sharp(data,{raw:{width:w,height:h,channels:1}}).resize(width,height).greyscale().raw().toBuffer({resolveWithObject:true})
  const rgb=Buffer.alloc(width*height*3)
  for(let i=0;i<width*height;i++){
     const l=pixels[i*info.channels]
     rgb[3*i]=Math.round(l*.775+51)
     rgb[3*i+1]=Math.round(l*.778+50.8)
     rgb[3*i+2]=Math.round(l*.759+49.8)
  }
  await sharp(rgb,{raw:{width,height,channels:3}}).composite([{input:mask}]).webp({quality:mobile?82:86}).toFile(mobile?'public/concreto-m.webp':'public/concreto.webp')
}
