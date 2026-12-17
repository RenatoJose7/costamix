import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { mergeDocuments, unpartition, meshopt, weld, textureCompress, prune, dedup, joinPrimitives, simplifyPrimitive } from '@gltf-transform/functions'
import { MeshoptEncoder,MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const doc=await io.read('tools/raw.glb')
mergeDocuments(doc,await io.read('tools/motion.glb'))
await doc.transform(unpartition())
const root=doc.getRoot()
const groups=root.listScenes().flatMap(scene=>scene.listChildren())
const common=doc.createMaterial('Acabamentos')
const instances=new Map()
const kinds=['','Vidro','Borracha','Farol','Cromo','Esmalte','Pintura','Refletor','Âmbar']
await doc.transform(weld())
for(const group of groups){
 const name=group.getName()
 const id=(root.listScenes()[1].listChildren().includes(group)?'Motion-':'')+name.replace('Roda2','Roda1').replace(/D$/,'E')
 const solids=[]
 for(const child of group.listChildren()){
  const prim=child.getMesh().listPrimitives()[0], mat=prim.getMaterial()
  if(mat.getBaseColorTexture())continue
  child.dispose()
  if(instances.has(id))continue
  const type=mat.getName()
  if(['Chassi','Grade','ABS','Aço'].includes(type))simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:.73,error:.00065})
  // Um único lote por conjunto móvel. RGB guarda a cor linear; o atributo extra
  // transporta metalicidade, rugosidade, tipo de acabamento e oclusão pré-calculada.
  const color=prim.getAttribute('COLOR_0')
  const values=new Uint8Array(color.getCount()*4)
  const albedo=mat.getBaseColorFactor(),temp=[]
  for(let i=0;i<color.getCount();i++){
    const ao=color.getElement(i,temp)[0]
    values.set([Math.round(mat.getMetallicFactor()*255),Math.round(mat.getRoughnessFactor()*255),Math.max(0,kinds.indexOf(type)),Math.round(255*ao)],i*4)
    color.setElement(i,albedo)
  }
  prim.setAttribute('_SURFACE',doc.createAccessor().setType('VEC4').setArray(values).setNormalized(true).setBuffer(root.listBuffers()[0]))
  prim.setMaterial(common)
  solids.push(prim)
 }
 if(!instances.has(id))instances.set(id,doc.createMesh(id).addPrimitive(joinPrimitives(solids)))
 const node=doc.createNode(name+'-lote').setMesh(instances.get(id))
 if (name.endsWith('D'))node.setRotation([0,1,0,0])
 group.addChild(node)
}
await doc.transform(prune(),dedup(),weld(),textureCompress({encoder:sharp,targetFormat:'webp',quality:96}),
 meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:15,quantizeNormal:12,quantizeColor:12}))
await io.write('public/betoneira.glb',doc)
