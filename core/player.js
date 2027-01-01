import * as T from 'three'
import {createScene,enhance} from '../sdk.js'

const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true})
let shot
// Only the local developer CLI can supply a trusted browser module.
window.loadShot=async source=>{
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
 try{
  const mod=await import(url)
  shot=await mod.default(T,renderer)
  if(!shot.scene?.isScene||!shot.camera?.isCamera)throw Error('Expected {scene,camera,update}')
  enhance(shot.scene,renderer,shot.options)
 }finally{URL.revokeObjectURL(url)}
}
export function draw(spec,time,width){
 if(!shot){
  shot=createScene(spec)
  enhance(shot.scene,renderer,{...spec,target:spec.camera?.target})
 }
 if(renderer.domElement.width!==width)renderer.setSize(width,width*9/16,false)
 shot.update?.(time)
 renderer.render(shot.scene,shot.camera)
}
