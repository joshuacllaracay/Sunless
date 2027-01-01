import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {Forest,Scene,Options,draft,render} from './render.js'
import {registerMemory} from './memory.js'
import {z} from 'zod'
const server=new McpServer({name:'tideframe',version:'0.1.0'})
const reply=data=>({content:[{type:'text',text:JSON.stringify(data)}]})
registerMemory(server,reply)
server.registerTool('ocean_draft',{description:'Get the editable starting boat scene. Use this JSON for subsequent calls.',inputSchema:{}},async()=>reply(await draft()))
server.registerTool('enhance_ocean',{description:'Enable waves, wet finish, reflections, spray and cinematic lighting while keeping timing, camera and hull.',inputSchema:{scene:Scene}},async({scene})=>reply({...scene,mode:'final'}))
let busy=false
for(const forest of [true,false])for(const still of [true,false]){
 server.registerTool((still?'preview_':'render_')+(forest?'forest':'ocean'),{
 description:forest?('Wind in woodland branches, two perched birds. Natural, cool or monochrome. '+(still?'Midpoint PNG':'Silent MP4')):still?'Render a midpoint PNG locally. Returns path and WebGL device.':'Render local silent MP4. Can take minutes. Set mode final for cinematic shading.',
 inputSchema:{scene:forest?Forest:Scene,review:z.boolean().default(false).describe('Compare five frames, tune brightness and contrast, and verify encoded video. Returns report and corrected scene.'),...Options.shape,...(still?{position:z.number().min(0).max(1).default(.5).describe('Shot fraction from first to last frame')}:{})}
 },async({scene,...opts},{signal})=>{
  if(busy)throw Error('A render is already running')
  busy=true
  try{return reply(await render(scene,still,opts,signal))}finally{busy=false}
 })
}
await server.connect(new StdioServerTransport())

