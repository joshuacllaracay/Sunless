import * as T from './three.module.js'
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true})
const camera=new T.PerspectiveCamera(2*Math.atan(.36)*180/Math.PI,16/9,1,3000)
const world=new T.Scene(),loader=new T.TextureLoader()
const [woods,perch]=await Promise.all(['woodland.png','perch.png'].map(async file=>{
 const tex=await loader.loadAsync(file)
 tex.colorSpace=T.SRGBColorSpace
 const width=file==='perch.png'?1370:2730
 const obj=new T.Mesh(new T.PlaneGeometry(width,width*tex.image.height/tex.image.width),
 new T.MeshBasicMaterial({map:tex,transparent:file==='perch.png',alphaTest:.015}))
 world.add(obj)
 return obj
}))
woods.position.z=-980
perch.renderOrder=1
let seed=50
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const joints=[],leaves=[]
const twig=new T.CylinderGeometry(.78,1,1,6)
twig.translate(0,.5,0)
const bark=new T.MeshLambertMaterial({color:0x64502c})
// Curved laminae, with a lighter midrib and lateral veins.
const blade=new T.PlaneGeometry(1,1,8,20)
const pos=blade.attributes.position
for(let i=0;i<pos.count;i++){
 const u=pos.getX(i),v=pos.getY(i)+.5
 pos.setXYZ(i,u*.53*Math.pow(Math.sin(Math.PI*v),.72)*(i%2?.97:1),v,.18*v*v-.14*Math.abs(u)*Math.sin(Math.PI*v))
}
blade.computeVertexNormals()
const paper=document.createElement('canvas');paper.width=128;paper.height=256
const pen=paper.getContext('2d')
pen.fillStyle='#e8e8cf';pen.fillRect(0,0,128,256);pen.fillStyle='#bcbfa1';pen.fillRect(0,0,64,256)
pen.strokeStyle='#ffffcc88';pen.lineWidth=2
for(let y=0;y<256;y+=23){
 pen.beginPath();pen.moveTo(0,y-33);pen.lineTo(64,y);pen.lineTo(128,y-33);pen.stroke()
}
pen.fillStyle='#ffffcc';pen.fillRect(62,0,4,256)
const texture=new T.CanvasTexture(paper)
const colors=[0x516a18,0x8e9e28,0x607920,0x384f16,0xabc039].map(color=>new T.MeshLambertMaterial({color,map:texture,side:T.DoubleSide}))
world.add(new T.HemisphereLight(0xfff5cb,0xc6cc9d,1.7))
const sun=new T.DirectionalLight(0xfff2bb,2.3)
sun.position.set(-1,2,1);world.add(sun)
function shoot(parent,x,y,z,angle,len,depth,phase){
 const pivot=new T.Group()
 pivot.position.set(x,y,z);parent.add(pivot)
 joints.push({pivot,angle,phase,depth})
 const rod=new T.Mesh(twig,bark)
 rod.scale.set(len*.024,len,len*.024);pivot.add(rod)
 if(depth){
  shoot(pivot,0,len,0,(rand()-.5)*.6,len*.8,depth-1,phase+.37)
  shoot(pivot,0,len*.66,0,(rand()<.5?-1:1)*(.55+rand()*.58),len*.68,depth-1,phase+.52)
 }
 if(depth<2)for(let j=0;j<7;j++){
  const leaf=new T.Mesh(blade,colors[Math.floor(rand()*colors.length)])
  leaf.position.set(0,len*(.15+.14*j),rand()*10)
  leaf.rotation.order='ZXY'
  leaf.rotation.z=(j%2?1:-1)*(.5+rand()*.96)
  leaf.rotation.x=rand()-.5
  leaf.scale.setScalar(30+rand()*38)
  pivot.add(leaf);leaves.push({leaf,a:rand()*6,b:rand()*2-1,phase})
 }
}
for(const args of [
 [-810,450,-130,-2,141,3,1],[800,470,-160,2.28,142,3,3],
 [380,555,-220,2.8,107,3,5],[-350,570,-240,-2.62,105,3,1],
 [-690,-380,105,-1.2,118,3,3],[650,-380,125,.99,109,3,5],
 [-1170,530,-690,-1.95,173,3,4],[1140,450,-710,2.05,164,3,1]
])shoot(world,...args)
const dust=new T.BufferGeometry(),points=new Float32Array(450)
const seeds=Array.from(points,rand)
dust.setAttribute('position',new T.BufferAttribute(points,3))
const pollen=new T.Points(dust,new T.PointsMaterial({color:0xffefaf,transparent:true,opacity:.46,size:2.4,depthWrite:false}))
pollen.frustumCulled=false;world.add(pollen)
export function draw(s,t,width){
 if(renderer.domElement.width!==width)renderer.setSize(width,width*9/16,false)
 const f=t/s.duration,w=s.wind
 camera.position.set(32*(f-.5)*s.push,0,1000-123*f*s.push)
 const gust=p=>w*(.73*Math.sin(2.7*t-p)+.4*Math.sin(4.6*t-.5*p)+.2*Math.sin(7*t-p))
 perch.position.y=-12+5*gust(.5)
 perch.rotation.z=.012*gust(1.1)
 for(const {pivot,phase,angle,depth} of joints){
  pivot.rotation.z=angle+gust(phase)*(.115-.027*depth)
  pivot.rotation.x=.09*gust(phase+2)
 }
 for(const {leaf,a,b,phase} of leaves){
  leaf.rotation.y=b+.65*gust(phase)+w*.34*Math.sin(t*10+a)
 }
 for(let i=0;i<points.length;i+=3){
  points[i]=((seeds[i]*2200+t*w*76)%2200)-1100
  points[i+1]=seeds[i+1]*1200-600+14*Math.sin(t*2+i)-t*6
  points[i+2]=seeds[i+2]*1200-950
 }
 dust.attributes.position.needsUpdate=true
 const grade={natural:[1,1,1],cool:[.7,.89,1.12],monochrome:[1,1,1]}[s.style]
 for(const o of [woods,perch])o.material.color.setRGB(...grade)
 renderer.render(world,camera)
 if(s.style==='monochrome'){

  // Use a canvas filter for the export via the shared capture hook.
  renderer.domElement.dataset.filter='grayscale(1)'
 }else renderer.domElement.dataset.filter=''
}

