import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {Scene,draft,Options} from './render.js'
import {serve} from './studio.js'
import {Project,enhanceScene} from './core/spec.js'
import {createScene,createParticles,enhance} from './sdk.js'
import {readFile} from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import {browserPath,render} from './render.js'
const example=JSON.parse(await readFile('examples/orbit.json','utf8'))
test('particle motion uses absolute time and acceleration',()=>{
 const {points,update}=createParticles({count:1,velocity:[0,2,0],acceleration:[0,-1,0],spread:0})
 update(1)
 assert.equal(points.geometry.attributes.position.getY(0),1.5)
 update(3)
 assert.equal(points.geometry.attributes.position.getY(0),0)
})
test('custom scenes validate, animate deterministically and restore the original rig',()=>{
 const input={mode:'scene',duration:120,objects:[{shape:'box',endPosition:[4,2,0],roughness:.8}]}
 const spec=enhanceScene(input,'neon')
 assert.equal(spec.objects[0].roughness,.8)
 assert.equal(spec.lighting,'neon')
 for(const bad of [{objects:[]},{objects:[{shape:'cone',start:.8,end:.1}]},{duration:121},{source:'file:///secret'},{objects:[{shape:'sphere',scale:[1,-1,1]}]}])
  assert.equal(Project.safeParse({...input,...bad}).success,false)
 const {scene,update}=createScene(spec)
 const mesh=scene.children[0]
 update(60);assert.deepEqual(mesh.position.toArray(),[2,1,0])
 update(0);assert.deepEqual(mesh.position.toArray(),[0,0,0])
 const renderer={shadowMap:{enabled:false}}
 scene.environment={}
 const restore=enhance(scene,renderer,spec)
 assert.equal(mesh.castShadow,true)
 restore()
 assert.equal(mesh.castShadow,false)
 assert.equal(scene.children.length,1)
 assert.equal(renderer.shadowMap.enabled,false)
})
test('studio applies valid edits and rejects invalid JSON',{skip:!process.env.RENDER_TEST},async()=>{
 const host=await serve()
 let browser
 try{
  browser=await puppeteer.launch({executablePath:browserPath(),args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage()
  await page.goto(host.url)
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('6 objects'))
  await page.evaluate(()=>{document.querySelector('#source').value='{}';document.querySelector('#apply').click()})
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('mode'))
 }finally{host.close();await browser?.close()}
 const shot=await render({mode:'module',duration:5},true,{width:640,moduleSource:await readFile('examples/ribbon.mjs','utf8')})
 console.log(shot.path)
})
import {assess,measure,tune,inspectVideo,improves} from './quality.js'

test('healthy grades are preserved, regressions rejected, bad frames detected',()=>{
 const normal=measure(Uint8Array.from([60,180]),1)
 const good=assess([normal])
 assert.deepEqual(tune({},()=>good).attempts,[])
 const dark={...normal,mean:55}
 assert.equal(improves(assess([dark,normal]),assess([normal,{...normal,white:.04}])),false)
 assert.equal(tune({},()=>assess([dark])).tone.brightness,1)
 assert.throws(()=>inspectVideo(Buffer.alloc(0),1),/mismatch/)
 assert.throws(()=>inspectVideo(Buffer.alloc(14400),1),/Blank/)
 const pixels=Buffer.from(Array.from({length:28800},(_,i)=>40+i%2*90+(i>=14400?40:0)))
 assert.deepEqual(inspectVideo(pixels,2).brightnessJumps,[1])
})
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('review memory persists across MCP sessions and isolates projects and families',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'sunless-test-'))
 const project='nature',family='forest'
 try{
  for(const phase of ['save','read']){
   const client=new Client({name:'memory-test',version:'1'})
   await client.connect(new StdioClientTransport({command:process.execPath,args:['server.js'],env:{SUNLESS_MEMORY_DIR:dir}}))
   try{
    const call=async(name,args)=>{
     const result=await client.callTool({name,arguments:args})
     assert.ok(!result.isError,result.content[0].text)
     return JSON.parse(result.content[0].text)
    }
    if(phase==='save'){
     for(const [decision,wind] of [['approved',.3],['rejected',1]])
      await call('save_shot_feedback',{project,scene:{mode:'forest',wind},decision,feedback:'Wind test',width:1920,fps:30})
    }else{
     const {baseline,recent}=await call('get_shot_context',{project,family})
     assert.equal(baseline.scene.wind,.3)
     assert.equal(baseline.fps,30)
     assert.equal(recent[0].decision,'rejected')
     for(const args of [{project:'other',family},{project,family:'ocean'}])
      assert.deepEqual(await call('get_shot_context',args),{baseline:null,recent:[]})
     assert.ok((await client.callTool({name:'get_shot_context',arguments:{project:'../other',family}})).isError)
    }
   }finally{await client.close()}
  }
 }finally{await rm(dir,{recursive:true,force:true})}
})

test('bounded scene and render inputs',async()=>{
 const s=await draft()
 for(const patch of [{duration:121},{waves:-1},{mode:'unknown'},{path:'outside'},{hull:'bad'}])
  assert.equal(Scene.safeParse({...s,...patch}).success,false)
 assert.equal(Options.safeParse({width:8000}).success,false)
})
test('studio exposes only scene assets',async()=>{
 const host=await serve()
 try{
  for(const path of ['/','/scene.js','/three.module.js','/three.core.js','/draft.json'])
   assert.equal((await fetch(host.url+path)).status,200)
  assert.equal((await fetch(host.url+'/server.js')).status,404)
 }finally{host.close()}
})
test('stdio client can enhance a draft without changing the shot',async()=>{
 const client=new Client({name:'test',version:'1'})
 await client.connect(new StdioClientTransport({command:process.execPath,args:['server.js']}))
 try{
  assert.equal((await client.listTools()).tools.length,11)
  const call=async(name,args={})=>{
   const res=await client.callTool({name,arguments:args})
   assert.ok(!res.isError,res.content[0].text)
   return JSON.parse(res.content[0].text)
  }
  const s=await call('ocean_draft')
  const enhanced=await call('enhance_scene',{scene:example,preset:'sunset'})
  assert.equal(enhanced.lighting,'sunset')
  assert.deepEqual(enhanced.camera,example.camera)
  const final=await call('enhance_ocean',{scene:s})
  assert.deepEqual(final,{...s,mode:'final'})
  if(process.env.RENDER_TEST){
   console.log((await call('preview_scene',{scene:{...example,particles:{origin:[0,1,0]}},width:640})).path)
   const video=await call('render_scene',{scene:example,width:1280,review:true})
   assert.equal(video.review.encoded.frames,120)
   console.log(video.path,video.review.encoded)
   const healthy=await call('preview_ocean',{scene:final,width:640,review:true})
   console.log('Baseline',healthy.review.before.issues,healthy.review.tone)
   assert.equal(healthy.review.attempts.length,0)
   for(const [family,scene] of [['ocean',{...final,brightness:.5}],['forest',{mode:'forest',contrast:.5}]]){
    const result=await call('render_'+family,{scene:{...scene,duration:2},width:640,review:true})
    const {before,after,encoded,report}=result.review
    console.log(report,before.penalty,after.penalty,encoded)
    assert.ok(after.penalty<before.penalty)
    assert.equal(encoded.frames,48)
   }
  }
 }finally{await client.close()}
})
