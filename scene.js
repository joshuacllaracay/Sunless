import * as T from './three.module.js'

const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,16/9,.1,150)
const boat=new T.Group()
scene.add(boat)
const key=new T.DirectionalLight(0xffdfb0,3)
key.position.set(-6,7,3)
scene.add(key,new T.HemisphereLight(0xc4e2ff,0x325775,2))
const paint=new T.MeshStandardMaterial({roughness:.26,metalness:.18})
const steel=new T.MeshStandardMaterial({color:0x182938,metalness:.4,roughness:.32})
const ivory=new T.MeshStandardMaterial({color:0xe1dcca})
const glass=new T.MeshStandardMaterial({color:0x132436,emissive:0xff8b28})
function part(geo,mat,x,y,z){
 const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);boat.add(mesh);return mesh
}
function box(x,y,z,w,h,d,m=steel){return part(new T.BoxGeometry(w,h,d),m,x,y,z)}
// Tapered workboat hull, bow towards +X.
const outline=new T.Shape()
outline.moveTo(-2,-.74);outline.lineTo(.8,-.74);outline.quadraticCurveTo(2,-.65,2.45,0)
outline.quadraticCurveTo(2,.65,.8,.74);outline.lineTo(-2,.74);outline.closePath()
function hull(y,depth,m){
 const g=new T.ExtrudeGeometry(outline,{depth,bevelSegments:3,bevelThickness:.04,bevelSize:.04})
 g.rotateX(-Math.PI/2);part(g,m,0,y,0)
}
hull(-.56,1.08,paint);hull(.53,.07,steel);hull(.62,.02,ivory)
box(-.26,.93,0,1.64,.56,1.23,ivory)
box(-.26,1.46,0,1.55,.53,1.15,glass)
for(const z of [-.6,.6])for(const x of [-1.04,-.52,0,.52])box(x,1.47,z,.055,.59,.055)
box(-.26,1.78,0,1.87,.12,1.46)
box(-.4,2.32,0,.055,1.1,.055);box(-.4,2.5,0,.78,.045,.045)
box(-.4,2.9,0,.09,.11,.09,glass);box(-1.36,1.33,0,.29,1.45,.32)
box(-1.36,1.91,0,.31,.14,.34,paint)
for(const z of [-.78,.78]){
 for(const x of [-1.6,-.9,.8])part(new T.TorusGeometry(.18,.065,10,24),steel,x,.38,z)
 for(const x of [.66,1.07,1.48])box(x,.84,z*.71,.026,.42,.026)
 box(1.07,1.05,z*.71,.87,.033,.033)
}
const uniforms={clock:{value:0},foam:{value:0},film:{value:0}}
const sky=new T.Mesh(new T.SphereGeometry(95,48,24),new T.ShaderMaterial({
 side:T.BackSide,uniforms,vertexShader:`
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 dir;uniform float film;
 void main(){
 vec3 d=normalize(dir);
 float glow=pow(max(0.,dot(d,normalize(vec3(-.63,.13,-.8)))),26.);
 vec3 c=mix(vec3(.56,.72,.76),vec3(.045,.115,.19),smoothstep(-.05,.32,d.y));
 c+=vec3(.58,.26,.08)*glow;
 gl_FragColor=vec4(mix(vec3(.61,.8,.94),c,film),1.);
 }`}))
scene.add(sky)
const g=new T.PlaneGeometry(46,46,210,210);g.rotateX(-Math.PI/2)
const pos=g.attributes.position,base=pos.array.slice()
const sea=new T.Mesh(g,new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
 varying vec3 p,n;
 void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 p,n;uniform float clock,foam,film;
 void main(){
 vec3 v=normalize(cameraPosition-p);
 vec3 N=normalize(n+vec3(.05*sin(p.z*17.+clock*3.+sin(p.x*6.)),0.,.035*cos(p.x*12.+clock*4.)));
 float f=.02+.98*pow(1.-clamp(dot(v,N),0.,1.),5.);
 vec3 c=mix(vec3(.016,.125,.17)+max(0.,p.y)*vec3(.06,.31,.29),vec3(.65,.84,.9),f);
 float sun=max(dot(reflect(-v,N),normalize(vec3(-.63,.13,-.8))),0.);
 c+=vec3(1.,.74,.42)*pow(sun,90.);
 float wake=exp(-abs(abs(p.z)-.85+.12*min(p.x,0.))*6.-abs(p.x)*.45);
 float noise=sin(21.*p.x+clock*4.)*cos(23.*p.z+sin(p.x*13.));
 c=mix(c,vec3(.86,.96,.99),foam*smoothstep(.29,.56,p.y+.12*noise+wake*.63));
 c*=1.-.65*exp(-.25*p.x*p.x-1.1*p.z*p.z);
 c=mix(c,vec3(.59,.72,.75),smoothstep(7.,23.,length(p)));
 gl_FragColor=vec4(mix(vec3(.12,.45,.65),c,film),1.);
 }`}))
scene.add(sea)
// Gerstner components [direction angle, amplitude, wavenumber].
const waves=[[.3,.34,1.25],[1.8,.19,2.23],[-.67,.09,4.45],[.92,.04,8]].map(([a,h,k])=>[Math.cos(a),Math.sin(a),h,k,Math.sqrt(9.81*k)])
function wave(x,z,t,A,i){
 let y=0,X=x,Z=z
 for(const [u,v,h,k,w] of waves){
  const q=k*(x*u+z*v)-w*t,r=.36*h*A*Math.cos(q)
  X+=u*r;Z+=v*r;y+=h*A*Math.sin(q)
 }
 if(i!==undefined)pos.setXYZ(i,X,y,Z)
 return y
}
function particles(count,lines){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*(lines?6:3)),3))
 const m={color:0xe0faff,transparent:true,opacity:lines?.32:.72,depthWrite:false}
 const obj=lines?new T.LineSegments(geo,new T.LineBasicMaterial(m)):new T.Points(geo,new T.PointsMaterial({...m,size:.034}))
 obj.frustumCulled=false;scene.add(obj);return geo
}
const rain=particles(1800,true),spray=particles(480,false)
const fract=x=>x-Math.floor(x)
export function draw(s,t,width){
 const final=s.mode==='final',A=final?s.waves:0
 if(renderer.domElement.width!==width)renderer.setSize(width,width*9/16,false)
 uniforms.clock.value=t;uniforms.foam.value=s.foam;uniforms.film.value=+final
 paint.color.set(s.hull);glass.emissiveIntensity=final?1.35:0
 renderer.toneMapping=final?T.ACESFilmicToneMapping:T.NoToneMapping
 for(let i=0;i<pos.count;i++)wave(base[i*3],base[i*3+2],t,A,i)
 pos.needsUpdate=true;g.computeVertexNormals()
 const y=(x,z)=>wave(x,z,t,A)
 boat.position.y=(y(-1,0)+y(1,0)+y(0,0)*2)/4
 boat.rotation.z=Math.atan((y(1.6,0)-y(-1.6,0))/3.2)
 boat.rotation.x=Math.atan((y(0,-.7)-y(0,.7))/1.4)*.7
 const drops=final?Math.floor(1800*s.rain):0
 rain.setDrawRange(0,drops*2)
 for(let i=0;i<drops;i++){
  const x=fract(i*.618-t*.16)*16-8,h=fract(i*.732-t*1.7)*10,z=fract(i*.41421)*14-7
  rain.attributes.position.setXYZ(i*2,x,h,z).setXYZ(i*2+1,x+.037,h+.24,z)
 }
 rain.attributes.position.needsUpdate=true
 const count=Math.floor(480*s.foam*A)
 spray.setDrawRange(0,count)
 for(let i=0;i<count;i++){
  const a=fract(i*.618+t*1.3),x=2.25-a*1.8,z=(i%2?1:-1)*(.35+a*(.7+fract(i*.71)))
  spray.attributes.position.setXYZ(i,x,y(x,z)+a*(1-a)*fract(i*.37)*2,z)
 }
 spray.attributes.position.needsUpdate=true
 const angle=.48+s.orbit*(t/s.duration-.5)*1.8
 camera.position.set(8.8*Math.sin(angle),2.2,8.8*Math.cos(angle))
 camera.lookAt(0,.96,0);sky.position.copy(camera.position)
 renderer.render(scene,camera)
}
