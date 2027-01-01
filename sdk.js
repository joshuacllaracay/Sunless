import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

const palettes={
 studio:[0xfff3df,0xbddaff,0xefffff],
 sunset:[0xffae65,0x978be5,0xff682d],
 neon:[0x68edff,0x9955ff,0xff257a]
}

// Adds a removable light rig. Existing materials, animation and camera stay owned by the caller.
export function enhance(scene,renderer,{lighting='studio',shadows=true,exposure=1,target=[0,1,0],radius=5}={}){
 const draft=lighting==='draft'
 if(!draft&&!Object.hasOwn(palettes,lighting))throw Error('Unknown lighting preset')
 const rig=new T.Group(),previous={environment:scene.environment,tone:renderer.toneMapping,
  exposure:renderer.toneMappingExposure,enabled:renderer.shadowMap.enabled,type:renderer.shadowMap.type}
 const flags=[]
 let environment
 renderer.toneMapping=draft?T.NoToneMapping:T.ACESFilmicToneMapping
 renderer.toneMappingExposure=exposure
 renderer.shadowMap.enabled=!draft&&shadows
 renderer.shadowMap.type=T.PCFShadowMap
 if(draft)rig.add(new T.HemisphereLight(0xffffff,0x888888,2))
 else{
  const colors=palettes[lighting]
  if(!scene.environment){
   const generator=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
   environment=generator.fromScene(room,.04)
   scene.environment=environment.texture
   room.dispose();generator.dispose()
  }
  rig.position.fromArray(target)
  const aim=new T.Object3D()
  rig.add(aim)
  for(const [i,[x,y,z,power]] of [[-1,2,1,2.6],[1,.5,.7,.85],[.5,1,-1,3.6]].entries()){
   const lamp=new T.DirectionalLight(colors[i],power)
   lamp.position.set(x,y,z).multiplyScalar(radius)
   lamp.target=aim
   if(i===0&&shadows){
    lamp.castShadow=true
    lamp.shadow.mapSize.set(2048,2048)
    Object.assign(lamp.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:.01,far:radius*6})
    lamp.shadow.camera.updateProjectionMatrix()
    lamp.shadow.normalBias=radius*.002
    lamp.shadow.bias=-.00012
   }
   rig.add(lamp)
  }
  if(shadows)scene.traverse(o=>{
   if(!o.isMesh)return
   flags.push([o,o.castShadow,o.receiveShadow])
   o.receiveShadow=true
   o.castShadow=!o.userData.sunlessFloor
  })
 }
 scene.add(rig)
 return ()=>{
  scene.remove(rig)
  rig.traverse(o=>o.shadow?.dispose())
  for(const [o,cast,receive] of flags){o.castShadow=cast;o.receiveShadow=receive}
  scene.environment=previous.environment
  environment?.dispose()
  renderer.toneMapping=previous.tone;renderer.toneMappingExposure=previous.exposure
  renderer.shadowMap.enabled=previous.enabled;renderer.shadowMap.type=previous.type
 }
}

const shapes={
 box:()=>new T.BoxGeometry(),sphere:()=>new T.SphereGeometry(.5,64,40),
 cylinder:()=>new T.CylinderGeometry(.5,.5,1,64),cone:()=>new T.ConeGeometry(.5,1,64),
 torus:()=>new T.TorusGeometry(.42,.08,32,96),knot:()=>new T.TorusKnotGeometry(.32,.095,192,32),
 icosahedron:()=>new T.IcosahedronGeometry(.5),plane:()=>new T.PlaneGeometry()
}
const zero=[0,0,0],unit=[1,1,1]
const smooth=t=>t*t*(3-2*t)
// Absolute time and a repeatable seed keep particles aligned across seeks and exports.
export function createParticles({count=400,origin=zero,velocity=[0,1,0],acceleration=[0,-.25,0],
 spread=.5,life=3,size=.035,color='#ffeabb'}={}){
 const geometry=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(count*3),3)
 geometry.setAttribute('position',xyz)
 let seed=137
 const speeds=Array.from({length:count*3},(_,i)=>{
  seed=seed*16807%2147483647
  return velocity[i%3]+spread*(seed/2147483647*2-1)
 })
 const material=new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color(color)},diameter:{value:size}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float diameter;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(diameter*360./max(.01,-eye.z),1.,64.);
   }`,
  fragmentShader:`uniform vec3 tint;
   void main(){
    float a=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(tint,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const points=new T.Points(geometry,material)
 points.frustumCulled=false
 return {points,update(seconds){
  for(let i=0;i<count;i++){
   const t=(seconds+life*i/count)%life
   for(let k=0;k<3;k++)xyz.array[3*i+k]=origin[k]+speeds[3*i+k]*t+.5*acceleration[k]*t*t
  }
  xyz.needsUpdate=true
 }}
}
function mix(out,a,b=a,t){
 return out.set(...a.map((v,i)=>v+(b[i]-v)*t))
}
export function createScene(spec){
 const scene=new T.Scene(),cam=spec.camera??{},camera=new T.PerspectiveCamera(cam.fov??38,16/9,.01,4000)
 scene.background=new T.Color(spec.background??'#182231')
 if(spec.fog)scene.fog=new T.FogExp2(scene.background,spec.fog)
 const tracks=[],geometries=new Map(),tmp=new T.Vector3()
 function add(o,floor=false){
  if(!geometries.has(o.shape))geometries.set(o.shape,shapes[o.shape]())
  const material=new T.MeshPhysicalMaterial({color:o.color??'#eeeeee',roughness:o.roughness??.48,
   metalness:o.metalness??0,clearcoat:o.coat??0,emissive:o.emission??0,emissiveIntensity:o.glow??1,
   side:o.shape==='plane'?T.DoubleSide:T.FrontSide,flatShading:o.shape==='icosahedron'})
  const mesh=new T.Mesh(geometries.get(o.shape),material)
  mesh.userData.sunlessFloor=floor
  scene.add(mesh)
  const start=o.start??0,end=o.end??1
  if(end<=start)throw Error('Animation end must exceed start')
  tracks.push((p,seconds)=>{
   const a=T.MathUtils.clamp((p-start)/(end-start),0,1),t=o.ease==='linear'?a:smooth(a)
   mix(mesh.position,o.position??zero,o.endPosition,t)
   mix(mesh.scale,o.scale??unit,o.endScale,t)
   mix(tmp,o.rotation??zero,o.endRotation,t)
   mesh.rotation.set(...tmp.toArray().map((v,i)=>T.MathUtils.degToRad(v+(o.spin?.[i]??0)*seconds)))
  })
 }
 spec.objects.forEach(o=>add(o))
 if(spec.particles){
  const emitter=createParticles(spec.particles)
  scene.add(emitter.points)
  tracks.push((_,seconds)=>emitter.update(seconds))
 }
 if(spec.floor)add({shape:'plane',color:spec.floor,rotation:[-90,0,0],scale:[300,300,1],roughness:.65},true)
 function update(seconds){
  const p=T.MathUtils.clamp(seconds/spec.duration,0,1)
  for(const track of tracks)track(p,seconds)
  mix(camera.position,cam.position??[3,2.5,6],cam.endPosition,smooth(p))
  camera.lookAt(mix(tmp,cam.target??[0,1,0],cam.endTarget,smooth(p)))
 }
 update(0)
 return {scene,camera,update}
}
