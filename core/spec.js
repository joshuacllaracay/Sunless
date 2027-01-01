import {z} from 'zod'

const fraction=z.number().min(0).max(1)
const scalar=z.number().min(-1000).max(1000)
const vector=z.array(scalar).length(3)
const color=z.string().regex(/^#[a-f0-9]{6}$/i)
export const duration=z.number().int().min(1).max(120)
export const tone={brightness:z.number().min(.5).max(1.5).optional(),contrast:z.number().min(.5).max(1.5).optional()}
export const lighting=z.enum(['draft','studio','sunset','neon'])
const object=z.object({
 shape:z.enum(['box','sphere','cylinder','cone','torus','knot','icosahedron','plane']),
 position:vector.optional(),rotation:vector.optional(),
 scale:z.array(z.number().min(.001).max(1000)).length(3).optional(),
 endPosition:vector.optional(),endRotation:vector.optional(),endScale:z.array(z.number().min(.001).max(1000)).length(3).optional(),
 spin:vector.optional().describe('Degrees per second XYZ'),
 ease:z.enum(['smooth','linear']).optional(),
 start:fraction.optional(),end:fraction.optional(),
 color:color.optional(),metalness:fraction.optional(),roughness:fraction.optional(),
 coat:fraction.optional(),emission:color.optional(),glow:z.number().min(0).max(10).optional()
}).strict().refine(o=>(o.end??1)>(o.start??0),'end must exceed start')
export const Project=z.object({
 mode:z.literal('scene'),duration:duration.default(5),...tone,
 background:color.optional(),fog:fraction.optional(),lighting:lighting.default('studio'),shadows:z.boolean().default(true),
 exposure:z.number().min(.1).max(3).default(1),
 floor:color.optional().describe('Optional horizontal ground at y=0'),
 particles:z.object({
  count:z.number().int().min(1).max(10000).default(400),
  origin:vector.optional(),velocity:vector.optional(),acceleration:vector.optional(),
  spread:z.number().min(0).max(50).optional(),life:z.number().min(.1).max(120).optional(),
  size:z.number().min(.001).max(1).optional(),color:color.optional()
 }).strict().optional(),
 camera:z.object({position:vector.optional(),target:vector.optional(),endPosition:vector.optional(),endTarget:vector.optional(),
  fov:z.number().min(5).max(120).optional()}).strict().optional(),
 objects:z.array(object).min(1).max(128)
}).strict()

export function enhanceScene(input,preset='studio'){
 const scene=Project.parse(input)
 return {...scene,lighting:lighting.exclude(['draft']).parse(preset),shadows:true,
  objects:scene.objects.map(o=>({roughness:.32,metalness:.12,coat:.22,...o}))}
}
