import puppeteer from 'puppeteer-core'
import {z} from 'zod'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {randomUUID} from 'node:crypto'
import {serve} from './studio.js'
import {inspectVideo} from './quality.js'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

const fraction=z.number().min(0).max(1)
const tone={brightness:z.number().min(.5).max(1.5).optional(),contrast:z.number().min(.5).max(1.5).optional()}
export const Forest=z.object({
 ...tone,
 mode:z.literal('forest').default('forest'),duration:z.number().int().min(1).max(30).default(5),
 wind:fraction.default(.78),push:fraction.default(.68),
 style:z.enum(['natural','cool','monochrome']).default('natural')
}).strict()
export const Scene=z.object({
 ...tone,
 mode:z.enum(['draft','final']),hull:z.string().regex(/^#[0-9a-f]{6}$/i),
 waves:fraction,foam:fraction,rain:fraction,orbit:fraction,duration:z.number().int().min(1).max(30)
}).strict()
export const Options=z.object({
 width:z.union([z.literal(640),z.literal(1280),z.literal(1920)]).default(1280),
 fps:z.union([z.literal(24),z.literal(30)]).default(24)
})
export async function draft(){return Scene.parse(JSON.parse(await readFile(new URL('draft.json',import.meta.url),'utf8')))}
export async function render(input,still=true,options={},signal){
 const scene=z.union([Scene,Forest]).parse(input),{width,fps}=Options.parse(options)
 const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p))
 if(!executablePath)throw Error('Set CHROME_PATH to your Chrome or Edge executable')
 const dir=fileURLToPath(new URL('./renders/',import.meta.url))
 await mkdir(dir,{recursive:true})
 const path=dir+scene.mode+'-'+randomUUID()+(still?'.png':'.mp4')
 const host=await serve()
 let browser,encoder,error='',done
 try{
  browser=await puppeteer.launch({executablePath,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
  const page=await browser.newPage()
  let failure
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))failure=m.text()})
  page.on('pageerror',e=>failure=e.message)
  await page.goto(host.url+(scene.mode==='forest'?'#forest':'#render'))
  await page.waitForFunction(()=>window.frame||!document.querySelector('#status').textContent.startsWith('Initializing'))
  const device=await page.evaluate(()=>{
   if(!window.frame)throw Error(document.querySelector('#status').textContent)
   const gl=document.querySelector('canvas').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  })
  let review
  if(options.review){
   review=await page.evaluate((s,f)=>window.review(s,f),scene,fps)
   if(failure)throw Error(failure)
   Object.assign(scene,review.tone)
  }
  if(!still){
   encoder=spawn('ffmpeg',['-loglevel','error','-framerate',String(fps),'-f','image2pipe','-vcodec','png','-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','-f','mp4',path+'.part'],{windowsHide:true})
   encoder.stderr.on('data',b=>error+=b)
   encoder.stdin.on('error',e=>failure=e.message)
   done=once(encoder,'close').catch(e=>{failure=e.message;return [-1]})
  }
  const frames=still?1:scene.duration*fps
  for(let i=0;i<frames;i++){
   signal?.throwIfAborted()
   const frame=still?Math.round((options.position??.5)*(scene.duration*fps-1)):i
   const png=Buffer.from(await page.evaluate((...args)=>window.frame(...args),scene,frame/fps,width),'base64')
   if(failure)throw Error(failure+error)
   if(still)await writeFile(path+'.part',png)
   else await new Promise((ok,no)=>encoder.stdin.write(png,e=>e?no(e):ok()))
  }
  if(encoder){
   encoder.stdin.end()
   if((await done)[0]!==0)throw Error(error||failure||'FFmpeg failed')
  }
  if(review && !still){
   const {stdout}=await promisify(execFile)('ffmpeg',['-v','error','-xerror','-i',path+'.part','-vf','scale=160:90','-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','pipe:1'],
    {encoding:'buffer',maxBuffer:16*1024*1024,windowsHide:true,signal})
   review.encoded=inspectVideo(stdout,frames)
  }
  if(review){
   review.scene=scene
   review.report=path+'.json'
   await writeFile(review.report,JSON.stringify({width,fps,...review},null,2))
  }
  await rename(path+'.part',path)
  return {path,device,frames,width,height:width*9/16,seconds:still?0:scene.duration,review}
 }finally{
  if(encoder&&encoder.exitCode===null){encoder.kill();await done}
  host.close();await browser?.close();await rm(path+'.part',{force:true})
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [file='draft.json',action='preview',width='1280']=process.argv.slice(2)
 const scene=z.union([Scene,Forest]).parse(JSON.parse(await readFile(file,'utf8')))
 if(!['preview','video','enhance','review'].includes(action))throw Error('Use preview, video, enhance or review')
 if(action==='enhance'&&scene.mode!=='forest')scene.mode='final'
 console.log(await render(scene,action==='preview',{width:Number(width),review:action==='review'}))
}

