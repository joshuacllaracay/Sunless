import {Project,enhanceScene,lighting} from './core/spec.js'
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {Forest,Scene,Options,draft,render} from './render.js'
import {registerMemory} from './memory.js'
import {z} from 'zod'
const server=new McpServer({name:'sunless',version:'0.2.0'})
const reply=data=>({content:[{type:'text',text:JSON.stringify(data)}]})
registerMemory(server,reply)
server.registerTool('ocean_draft',{description:'Get the editable starting boat scene. Use this JSON for subsequent calls.',inputSchema:{}},async()=>reply(await draft()))
server.registerTool('enhance_ocean',{description:'Enable waves, wet finish, reflections, spray and cinematic lighting while keeping timing, camera and hull.',inputSchema:{scene:Scene}},async({scene})=>reply({...scene,mode:'final'}))
server.registerTool('enhance_scene',{
 description:'Upgrade a custom JSON scene with a light rig, shadows and physical material defaults. Retains explicit material choices, transforms, camera and timing.',
 inputSchema:{scene:Project,preset:lighting.exclude(['draft']).default('studio')}
},async({scene,preset})=>reply(enhanceScene(scene,preset)))
let busy=false
for(const [family,schema] of [['scene',Project],['forest',Forest],['ocean',Scene]])for(const still of [true,false]){
 server.registerTool((still?'preview_':'render_')+family,{
 description:family==='scene'?((still?'Preview PNG':'Render MP4')+' for a custom 3D composition. mode scene, objects in world units, XYZ angles in degrees, timing fractions 0–1. Up to 120 seconds.'):family==='forest'?('Wind in woodland branches, two perched birds. Natural, cool or monochrome. '+(still?'Midpoint PNG':'Silent MP4')):still?'Render a midpoint PNG locally. Returns path and WebGL device.':'Render local silent MP4. Can take minutes. Set mode final for cinematic shading.',
 inputSchema:{scene:schema,review:z.boolean().default(false).describe('Compare five frames, tune brightness and contrast, and verify encoded video. Returns report and corrected scene.'),...Options.shape,...(still?{position:z.number().min(0).max(1).default(.5).describe('Shot fraction from first to last frame')}:{})}
 },async({scene,...opts},{signal,_meta,sendNotification})=>{
  if(busy)throw Error('A render is already running')
  const progressToken=_meta?.progressToken
  if(progressToken!==undefined)opts.onProgress=(progress,total)=>sendNotification({method:'notifications/progress',params:{progressToken,progress,total}})
  busy=true
  try{return reply(await render(scene,still,opts,signal))}finally{busy=false}
 })
}
await server.connect(new StdioServerTransport())
