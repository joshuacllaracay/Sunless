// Trusted browser entry point. Return absolute-time animation for reproducible previews.
export default function build(T){
 const scene=new T.Scene()
 scene.background=new T.Color('#141127')
 const camera=new T.PerspectiveCamera(36,16/9,.01,100)
 camera.position.set(0,0,7)
 const path=new T.CatmullRomCurve3(Array.from({length:160},(_,i)=>{
  const a=i*Math.PI/80,r=1.25+.46*Math.cos(5*a)
  return new T.Vector3(r*Math.cos(2*a),r*Math.sin(2*a),.58*Math.sin(5*a))
 }),true)
 const mesh=new T.Mesh(new T.TubeGeometry(path,640,.17,32,true),
  new T.MeshPhysicalMaterial({color:'#ffa467',metalness:.8,roughness:.24,clearcoat:.5}))
 scene.add(mesh)
 return {scene,camera,options:{lighting:'neon',target:[0,0,0]},update(t){mesh.rotation.set(t*.35,t*.7,t*.2)}}
}
