import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

// Atributos definidos em tools/optimize.mjs. A mesma malha conserva os
// acabamentos distintos de pintura, vidro, metal, borracha e faróis.
const vertexShader = `
#ifndef PRINT
attribute vec4 _surface;
#endif
varying vec3 n,v,albedo;
varying vec4 finish;
varying vec2 st;
void main(){
 vec4 p=vec4(position,1.);
 vec3 norm=normal;
 #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   norm=mat3(instanceMatrix)*norm;
 #endif
 p=modelViewMatrix*p;
 v=-p.xyz;
 n=normalize(normalMatrix*norm);
 #ifdef PRINT
 finish=vec4(.12,.25,5.,color.r);
 albedo=vec3(.945,.954,.962);
 st=uv;
 #else
 finish=vec4(_surface.xy,_surface.z*255.,_surface.w);
 albedo=color.rgb;
 st=position.xy;
 #endif
 gl_Position=projectionMatrix*p;
}`

// Ensaio de estúdio: difusores longos no teto e bandeiras escuras junto
// ao chão. A rugosidade controla a abertura dos reflexos de cada superfície.
const fragmentShader = `
uniform float quality;
#ifdef PRINT
uniform sampler2D decal;
#endif
varying vec3 n,v,albedo;
varying vec4 finish;
varying vec2 st;
float panel(float d,float extent,float blur){
 return 1.-smoothstep(extent,extent+blur,abs(d));
}
vec3 studioLight(vec3 r,float rough){
 float b=.026+rough*rough*.56;
 vec3 sky=mix(vec3(.039,.05,.072),vec3(.62,.71,.83),smoothstep(-.035,.73,r.y));
 sky+=vec3(.31,.30,.27)*(1.-smoothstep(-.82,-.32,r.y));
 sky+=vec3(2.3,2.22,2.1)*panel(r.y-.685-.11*r.x,.092,b);
 sky+=vec3(1.36,1.56,1.73)*panel(r.x+.73,.092,b)*smoothstep(-.26,.25,r.y);
 sky+=vec3(1.42)*smoothstep(.73,.995,r.x);
 if(quality>0.5){
   sky+=vec3(.65,.74,.8)*panel(r.y-.134,.012,b)*smoothstep(-.7,.4,r.x);
   sky+=vec3(1.55)*panel(r.x-.42,.038,b)*smoothstep(.06,.3,r.y);
   sky+=vec3(.99)*panel(r.y-.485-.11*r.x,.011,b);
 }
 return sky;
}
void main(){
 vec3 N=normalize(n),V=normalize(v);
 float metal=finish.x, rough=finish.y, id=floor(finish.z+.5),ao=finish.w;
 vec3 c=albedo;
 #ifdef PRINT
   vec3 ink=texture2D(decal,st).rgb;
   if(textureSize(decal,0).x<500 && min(ink.r,min(ink.g,ink.b))>.87)discard;
   c*=ink;
 #endif
 float nv=clamp(dot(N,V),0.,1.);
 vec3 r=reflect(-V,N);
 float d=max(0.,dot(N,vec3(-.439,.775,.454)));
 float fill=max(0.,dot(N,vec3(.775,.49,-.38)));
 float edge=smoothstep(.63,1.,dot(N,vec3(.71,.63,-.31)));
 vec3 light=vec3(.38,.4,.433)+N.y*.255+d*vec3(.557,.536,.514)+fill*.276;
 vec3 env=studioLight(r,rough);
 vec3 F0=mix(vec3(.04),c,metal);
 float grazing=pow(1.-nv,5.);
 vec3 fresnel=F0+(1.-F0)*grazing;
 vec3 result=c*light*(1.-metal*.91)+env*fresnel*pow(1.-rough,2.)*1.36;
 if(id==1.){
   // Vidro laminado com faixa escura superior e reflexos do estúdio.
   result=vec3(.004,.009,.014)+env*vec3(.036,.045,.058)*(.9+grazing*2.);
   result+=vec3(.016,.021,.027)*smoothstep(-.11,.35,r.y-.25*r.x);
 }else if(id==2.){
   result=c*(.44+.51*d+.17*N.y)+env*.009+vec3(.029)*grazing;
   #ifdef USE_INSTANCING
     if(quality>0.5){
       float a=atan(st.y,st.x)*8.913;
       float lug=smoothstep(.32,.47,abs(fract(a)-.5));
       result*=1.-.39*lug*smoothstep(.79,.96,length(st));
     }
   #endif
 }else if(id==3.){
   result+=vec3(.75,.83,.96)*(.23+.37*abs(r.y));
 }else if(id==5. || id==6.){
   result*=.897;
   result+=.084*edge+vec3(.038)*panel(r.y-.54-.15*r.x,.032,.06);
 }else if(id>=7.)result+=.24*c;
 result*=ao;
 // Compressão suave das altas luzes para preservar a curvatura do tambor.
 vec3 k=max(result-.72,vec3(0.));
 result=min(result,vec3(.72))+.28*k/(k+.28);
 gl_FragColor=vec4(result,1.);
 #include <colorspace_fragment>
}`
function floorShadow() {
  const sheet =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(768, 384)
      : document.createElement('canvas')
  sheet.width = 768
  sheet.height = 384
  const ctx = sheet.getContext('2d')!
  function spot(x: number, z: number, w: number, h: number, a: number) {
    ctx.save()
    ctx.translate(384 + x * 60, 192 + z * 60)
    ctx.scale(w * 60, h * 60)
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    grad.addColorStop(0, `rgba(19,23,26,${a})`)
    grad.addColorStop(0.55, `rgba(19,23,26,${a * 0.59})`)
    grad.addColorStop(1, 'rgba(19,23,26,0)')
    ctx.fillStyle = grad
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  for (const x of [-3, -1, 1, 2.6]) {
    spot(x + 0.41, -0.34, 3.29, 2.16, 0.33)
    spot(x, 0, 2.18, 1.29, 0.77)
  }
  for (const x of [-2.88, 1.56, 2.93])
    for (const z of [-1, 1]) {
      spot(x, z, 1.12, 0.53, 0.79)
      spot(x, z, 0.5, 0.32, 1)
    }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  const floor = new T.Mesh(
    new T.PlaneGeometry(12.8, 6.4),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  floor.rotation.x = -Math.PI / 2
  return floor
}

function wheels(truck:T.Group,names:string[]){
 const nodes=names.map(name=>truck.children.find(child=>child.name.startsWith(name))!)
 const meshes=nodes.map(node=>node.children[0] as T.Mesh)
 const set=new T.InstancedMesh(meshes[0].geometry,meshes[0].material,names.length)
 set.instanceMatrix.setUsage(T.DynamicDrawUsage)
 for(const node of nodes)truck.remove(node)
 truck.add(set)
 let last=NaN
 return (angle:number)=>{
    if(angle===last)return
    last=angle
    for(let i=0;i<meshes.length;i++){
      nodes[i].rotation.z=angle
      nodes[i].updateMatrixWorld(true)
      set.setMatrixAt(i,meshes[i].matrixWorld)
    }
    set.instanceMatrix.needsUpdate=true
 }
}
export async function studio(canvas:HTMLCanvasElement|OffscreenCanvas,bytes:ArrayBuffer){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'})
 const {scenes:[truck,light]}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,'/')
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(19,1,.25,55)
 const drum=truck.children.find(child=>child.name.startsWith('Tambor'))!
 const lightDrum=light.children.find(child=>child.name.startsWith('Tambor'))!
 // A carroceria usa dois níveis de detalhe, mas as superfícies com logotipo
 // são as mesmas o tempo todo. A troca não muda a leitura da marca.
 const prints=new T.Group(),printDrum=new T.Group()
 printDrum.position.copy(drum.position)
 prints.add(printDrum)
 for(const object of [...truck.children.flatMap(o=>o.children)]){
   if(object instanceof T.Mesh && object.material.map){
     if(object.parent===drum)printDrum.add(object)
     else prints.add(object)
   }
 }
 const axis=new T.Vector3(Math.cos(.222),Math.sin(.222),0)
 const target=new T.Vector3()
 const quality={value:2}
 function material(map?:T.Texture){
   if(map)map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
   return new T.ShaderMaterial({defines:map?{PRINT:1}:{}, uniforms:{quality,decal:{value:map||null}},vertexColors:true,vertexShader,fragmentShader})
 }
 const solid=material()
 scene.add(truck,light,prints)
 scene.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    const mat=obj.material as T.MeshStandardMaterial
    obj.material=mat.map?material(mat.map):solid
    mat.dispose()
 })
 const front=wheels(truck,['Roda0E','Roda0D'])
 const rear=wheels(truck,['Roda1E','Roda1D','Roda2E','Roda2D'])
 const lightFront=wheels(light,['Roda0E','Roda0D'])
 const lightRear=wheels(light,['Roda1E','Roda1D','Roda2E','Roda2D'])
 front(0);rear(0);lightFront(0);lightRear(0)
 const floor=floorShadow()
 scene.add(floor)
 await renderer.compileAsync(scene,camera)
 let w=0,h=0
 function resize(width:number,height:number,tier:number){
   quality.value=tier
   truck.visible=tier!==0
   light.visible=!truck.visible
   if(width===w&&height===h)return
   w=width;h=height
   renderer.setSize(w,h,false)
   camera.aspect=w/h
 }
 function draw(t:number,orbit:number,tilt:number,roll:number){
   const move=T.MathUtils.smoothstep(t,0,1), turn=T.MathUtils.smoothstep(t,1,2)
   const angle=.758+orbit*(1-move)-.58*move-.61*turn
   const elevation=.135+tilt*(1-move)+.073*move-.054*turn
   target.set(1.03*move-.85*turn,1.84+.58*move-.61*turn,0)
   const distance=19-7.5*move+6.9*turn
   camera.fov=2*Math.atan(8.71*.8*.5/distance)*180/Math.PI
   camera.position.set(-Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)).multiplyScalar(distance).add(target)
   camera.lookAt(target)
   camera.updateProjectionMatrix()
   drum.quaternion.setFromAxisAngle(axis,-.153-.21*move+.47*turn)
   lightDrum.quaternion.copy(drum.quaternion)
   printDrum.quaternion.copy(drum.quaternion)
   if(light.visible){lightFront(roll);lightRear(roll)}else{front(roll);rear(roll)}
   renderer.render(scene,camera)
 }
 return {resize,draw,renderer}
}
