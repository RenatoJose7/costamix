import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import {preview} from 'vite'
const name=process.argv[2]
const server=await preview({build:{outDir:process.env.BUILD_DIR||'dist'},preview:{port:4198,host:'127.0.0.1',strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--enable-unsafe-swiftshader']})
try{
for(const [width,height,dpr] of [[1905,959,1],[390,844,2]]){
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:dpr>1,isMobile:dpr>1})
const cdp=await page.context().newCDPSession(page)
await cdp.send('Performance.enable')
page.on('pageerror',e=>console.log(e.message))
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))})
await page.route(/studio.worker.*\.js$/,async route=>{
const response=await route.fetch()
const body=await response.text()
const match=body.match(/(\w+)\.draw\(\.\.\.(\w+)\.pose\)/)
if(!match)throw new Error(body.slice(-620))
const inst=body.replace('self.postMessage("drawn")',`(function(scene,t){
 const r=scene.renderer,info=r.info,gl=r.getContext()
 const data=[performance.timeOrigin+performance.now(),t,info.render.calls,info.render.triangles,gl.drawingBufferWidth,gl.drawingBufferHeight,info.memory.geometries,info.memory.textures,info.programs.length]
 self.postMessage({metric:data})
 self.postMessage("drawn")
})(${match[1]},${match[2]}.pose[0])`)
await route.fulfill({response,body:inst})
})
await page.addInitScript(()=>{
 window.samples=[]
 window.Worker=class extends Worker{constructor(...args){super(...args);this.addEventListener('message',e=>{if(e.data.metric){e.stopImmediatePropagation();window.samples.push(e.data.metric)}})}}
})
await page.goto('http://127.0.0.1:4198/')
await page.waitForFunction(()=>window.samples.length>0,null,{timeout:18000})
await page.waitForFunction(()=>performance.now()>2900)
const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]))
const start=await metrics()
const {dt,frames,initial}=await page.evaluate(async()=>{
const initial=samples.at(-1)
const dt=[]
const h=document.querySelector('.stage').offsetHeight
const begin=performance.now()
let last=begin
await new Promise(resolve=>{
function tick(){
 const now=performance.now()
 dt.push(now-last);last=now
 const t=Math.min(2,(now-begin)/2400)
 scrollTo({top:t*h,behavior:'instant'})
 if(t<2)requestAnimationFrame(tick);else resolve()
}
requestAnimationFrame(tick)
})
const frames=samples.filter(x=>x[0]>begin+performance.timeOrigin)
return {frames,dt,initial}
})
const end=await metrics()
await page.waitForFunction(()=>Date.now()-window.samples.at(-1)[0]>850)
const rest=await page.evaluate(()=>samples.at(-1))
const stats=arr=>{let a=arr.slice().sort((a,b)=>a-b),avg=a.reduce((x,y)=>x+y,0)/a.length;return [1000/avg,avg,a[Math.floor(a.length*.95)],a.at(-1)].map(x=>Math.round(10*x)/10)}
const report={width,height,dpr,initial,rest,raf:stats(dt),truck:stats(frames.slice(1).map((f,i)=>f[0]-frames[i][0])),samples:frames.length,heap:end.JSHeapUsedSize,layout:end.LayoutCount-start.LayoutCount,style:end.RecalcStyleCount-start.RecalcStyleCount,script:end.ScriptDuration-start.ScriptDuration}
console.log(JSON.stringify(report))
writeFileSync(name+width+'.json',JSON.stringify({report,frames,dt}))
await page.close()
}
}finally{await browser.close();server.httpServer.close()}
