import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

const files = {'/':'index.html','/scene.js':'scene.js','/draft.json':'draft.json'}
for(const file of ['quality.js','forest.js','woodland.png','perch.png'])files['/'+file]=file
for(const file of ['three.module.js','three.core.js']) files['/'+file]='node_modules/three/build/'+file

export async function serve(port=0){
  const server=http.createServer(async(req,res)=>{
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
  console.log('Tideframe studio', (await serve(4173)).url)

