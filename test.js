import test from 'node:test'
import assert from 'node:assert/strict'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {Scene,draft,Options} from './render.js'
import {serve} from './studio.js'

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
  assert.equal((await client.listTools()).tools.length,6)
  const call=async(name,args={})=>{
   const res=await client.callTool({name,arguments:args})
   assert.ok(!res.isError,res.content[0].text)
   return JSON.parse(res.content[0].text)
  }
  const s=await call('ocean_draft')
  const final=await call('enhance_ocean',{scene:s})
  assert.deepEqual(final,{...s,mode:'final'})
  if(process.env.RENDER_TEST){
   for(const scene of [s,final])console.log(await call('preview_ocean',{scene,width:640}))
   console.log(await call('render_ocean',{scene:final,width:1280}))
  }
 }finally{await client.close()}
})

