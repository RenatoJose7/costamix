import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import sharp from 'sharp'
const server=await createServer({server:{host:'127.0.0.1',port:4195}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage()
p.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,670))})
await p.route('**/capture',route=>route.fulfill({contentType:'text/html',body:'<canvas></canvas>'}))
await p.goto(server.resolvedUrls.local[0]+'capture')
const src=await p.evaluate(async()=>{
 const {studio}=await import('/src/studio.ts')
 const scene=await studio(document.querySelector('canvas'),await (await fetch('/betoneira.glb')).arrayBuffer())
 scene.resize(2376,1440,2)
 scene.draw(0,0,0,0)
 return document.querySelector('canvas').toDataURL()
})
const original=sharp(Buffer.from(src.split(',')[1],'base64'))
await original.clone().resize(1960).webp({quality:93}).toFile('public/frota.webp')
await original.clone().resize(1050).webp({quality:90}).toFile('public/frota-m.webp')
}finally{await browser.close();await server.close()}
