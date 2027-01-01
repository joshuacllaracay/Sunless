import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

import {Project} from './core/spec.js'
const files = {'/':'editor.html','/ocean':'index.html','/scene.js':'scene.js','/draft.json':'draft.json','/examples/orbit.json':'examples/orbit.json'}
for(const file of ['sdk.js','core/player.js','quality.js','forest.js','woodland.png','perch.png'])files['/'+file]=file
for(const file of ['three.module.js','three.core.js']) files['/'+file]=new URL(file,import.meta.resolve('three')).href

files['/room.js']=import.meta.resolve('three/addons/environments/RoomEnvironment.js')
export async function serve(port=0){
  const server=http.createServer(async(req,res)=>{
    if(req.url==='/validate' && req.method==='POST'){
      try{
        const chunks=[]
        let size=0
        for await(const chunk of req){
          if((size+=chunk.length)>256000)return res.writeHead(413).end('Scene too large')
          chunks.push(chunk)
        }
        const scene=Project.parse(JSON.parse(Buffer.concat(chunks).toString()))
        return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(scene))
      }catch(e){
        const issue=e.issues?.[0]
        return res.writeHead(400).end(issue?issue.path.join('.')+' '+issue.message:'Invalid JSON')
      }
    }
    const file=files[req.url]
    if(typeof file!=='string') return res.writeHead(404).end()
    try{
      const body=await readFile(new URL(file,import.meta.url))
      res.writeHead(200,{'Content-Type':file.endsWith('png')?'image/png':file.endsWith('js')?'text/javascript':file.endsWith('json')?'application/json':'text/html; charset=utf-8','Cache-Control':'no-store'})
      res.end(body)
    }catch{res.writeHead(500).end('Missing studio file')}
  })
  await new Promise((resolve,reject)=>server.once('error',reject).listen(port,'127.0.0.1',resolve))
  return {url:'http://127.0.0.1:'+server.address().port,close:()=>{server.close();server.closeAllConnections()}}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log('Sunless studio', (await serve(4173)).url)
