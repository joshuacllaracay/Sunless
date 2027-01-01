import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {Scene,draft,Options} from './render.js'
import {serve} from './studio.js'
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
 for(const patch of [{duration:100},{waves:-1},{mode:'unknown'},{path:'outside'},{hull:'bad'}])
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
  assert.equal((await client.listTools()).tools.length,8)
  const call=async(name,args={})=>{
   const res=await client.callTool({name,arguments:args})
   assert.ok(!res.isError,res.content[0].text)
   return JSON.parse(res.content[0].text)
  }
  const s=await call('ocean_draft')
  const final=await call('enhance_ocean',{scene:s})
  assert.deepEqual(final,{...s,mode:'final'})
  if(process.env.RENDER_TEST){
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

