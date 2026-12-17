type Size=[number,number,number]
export type Pose=[number,number,number,number]
export type Controller={
  draw:(pose:Pose,span:number,still:boolean)=>void
  dispose:()=>void
}

// Os níveis mudam apenas durante movimento contínuo. A imagem em repouso
// sempre recupera a resolução de apresentação, inclusive depois de um pico.
export async function renderer(canvas:HTMLCanvasElement,bytes:ArrayBuffer,onReady:()=>void,onLost:()=>void):Promise<Controller>{
  let tier=2,slow=0,fast=0,first=true,busy=true,dirty=false
  let span=0,still=false,sent=0,lastSize=0,lastTier=-1
  const pose:Pose=[0,0,0,0]
  const packet:{pose:Pose,size?:Size}={pose}
  const worker=typeof canvas.transferControlToOffscreen==='function'&&window.OffscreenCanvas&&typeof window.createImageBitmap==='function'?
    new Worker(new URL('./studio.worker.ts',import.meta.url),{type:'module'}):null
  const scene=worker?null:await (await import('./studio')).studio(canvas,bytes)
  let drawnStill=false
  function sample(ms:number){
    slow=ms>24?slow+1:Math.max(0,slow-1)
    fast=ms<13?fast+1:0
    if(ms>85||slow>=4||fast>=75){
      tier=ms>85?0:Math.max(0,Math.min(2,tier+(fast>=75?1:-1)))
      slow=fast=0
    }
  }
  function flush(){
    if(busy||!dirty||document.hidden)return
    busy=true
    dirty=false
    const level=still?2:tier
    const dpr=still?Math.min(2.25,Math.max(1.5,devicePixelRatio)):Math.min(devicePixelRatio,1.6)
    // Dimensões em degraus evitam realocar buffers a cada mudança de zoom.
    const high=Math.ceil(span*dpr/128)*128
    const unit=still?Math.min(high,2048):level===2?Math.min(1536,Math.ceil(span*dpr/512)*512):level===1?Math.min(896,Math.ceil(span/384)*384):480
    if(unit!==lastSize||level!==lastTier){
      packet.size=[Math.round(unit*1.32),Math.round(unit*.8),level]
      lastSize=unit;lastTier=level
    }else packet.size=undefined
    drawnStill=still
    sent=performance.now()
    if(worker)worker.postMessage(packet)
    else if(scene){
      if(packet.size)scene.resize(...packet.size)
      scene.draw(...pose)
      complete()
    }
  }
  function complete(){
    if(first){
      first=false
      requestAnimationFrame(onReady)
    }else if(!drawnStill)sample(performance.now()-sent)
    busy=false
    flush()
  }
  if(worker){
    const buffer=canvas.transferControlToOffscreen()
    worker.onmessage=({data})=>{
      if(data==='lost')onLost()
      else if(data==='drawn')complete()
      else if(data==='initialized'){busy=false;flush()}
    }
    worker.onerror=onLost
    worker.postMessage({canvas:buffer,bytes},[buffer,bytes])
  }else busy=false
  return {
    draw(coords,width,settled){
      for(let i=0;i<4;i++)pose[i]=coords[i]
      span=width;still=settled;dirty=true
      flush()
    },
    dispose(){worker?.terminate();scene?.renderer.dispose()}
  }
}
