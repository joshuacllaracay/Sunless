# Sunless

Sunless is a local Three.js rendering toolkit for people, developers and MCP agents. Build a 3D shot from JSON, add lighting to a Three.js project, or bring a custom animation module. Export PNG previews and silent H.264 MP4s with optional quality checks.

| Editable JSON scene | Custom Three.js geometry |
|---|---|
| [![Orbit](examples/orbit.png)](examples/orbit.json) | [![Ribbon](examples/ribbon.png)](examples/ribbon.mjs) |

## Quick start

Install Git, Node.js 22, Chrome or Edge with WebGL 2, and FFmpeg with libx264 on PATH. Tested on Windows. Set CHROME_PATH to the browser executable if auto-detection fails.

```sh
git clone https://github.com/joshuacllaracay/Sunless.git
cd Sunless
npm ci
npm start
```

Open [Sunless Studio](http://127.0.0.1:4173). Edit the example or open a Sunless scene JSON file. Click **Apply changes**, scrub the timeline, then save the scene to your project folder. Run exports in another terminal from that folder.

```sh
node render.js examples/orbit.json preview 640
node render.js examples/orbit.json review 1280
node render.js scene.json video 1920
```

The last command uses your saved file. Output lands in `renders/`. Use preview for a midpoint PNG, video for an MP4, enhance for studio defaults plus export, or review for automatic tone checks plus export. Widths are 640, 1280 and 1920. CLI playback is 24 fps. All modes support 1–120 whole seconds at 16:9. Two minutes at 24 fps means 2,880 frames. Frames stream to FFmpeg, and progress prints once per second of video. Render time depends on the scene and machine.

## Connect an agent

For an MCP client using mcpServers, add this local configuration with your actual absolute path. Restart the client. The studio does not have to be running. Use a long request timeout for video jobs. Clients requesting MCP progress receive frame counts.

```json
{"mcpServers":{"sunless":{"command":"node","args":["C:/projects/Sunless/server.js"]}}}
```

Try asking your agent

> Use Sunless to build a six-second animation of three copper rings turning around a blue glassy sphere. Show me a preview, then render at 720p with a gentle camera push.

The agent translates the brief into supported scene parameters. Call `preview_scene` or `render_scene` with the following example. Use just the inner scene object in Studio or the CLI.

```json
{
  "scene": {
    "mode":"scene","duration":6,"lighting":"studio","floor":"#25334b",
    "camera":{"position":[2,2,6],"endPosition":[0,1.8,4],"target":[0,1,0]},
    "objects":[
      {"shape":"sphere","position":[0,1,0],"color":"#107fa8","coat":0.8},
      {"shape":"torus","position":[0,1,0],"scale":[1.8,1.8,0.5],"spin":[0,60,0],"color":"#dc8648","metalness":0.9}
    ]
  },
  "width":1280,"fps":24,"review":true
}
```

Call `enhance_scene` with scene and preset (studio, sunset or neon) to get editable JSON with shadows and material defaults. Existing material values and timing are preserved. For exact camera checks preview at position 0, 0.5 and 1. Reuse the chosen scene with render_scene. Both accept 24 or 30 fps. All MCP inputs are structured data. Code execution and arbitrary file inputs are excluded from the MCP tools.

### Scene controls

See the [schema](core/spec.js) and [working example](examples/orbit.json). The scene uses Y up and HEX colors such as #4080ff.

- Combine 1–128 objects using box, sphere, cylinder, cone, torus, knot, icosahedron and plane. Set position, rotation and scale as XYZ arrays. Angles use degrees.
- Animate with endPosition, endRotation, endScale and spin (degrees per second). The optional start and end fractions bound interpolation. Spin runs continuously. Ease is smooth or linear.
- Set color, roughness, metalness, coat, emission and glow. Choose draft, studio, sunset or neon lighting. Adjust exposure, shadows, floor, background and fog.
- Camera supports position, endPosition, target, endTarget and fov. The default targets [0,1,0].
- Add particles with count, color, origin, velocity, acceleration, life (seconds), spread and size. Motion repeats deterministically when seeking.

## Three.js developers

For an existing app, install the Git checkout as a local dependency with `npm install ../Sunless` from a sibling project. Use a bundler with Three.js module resolution. The package is private and is not published to the npm registry.

```js
import { enhance } from 'sunless'

// Use existing THREE.Scene and THREE.WebGLRenderer instances.
const restore = enhance(scene, renderer, {
  lighting: 'studio', shadows: true, target: [0, 1, 0], radius: 5, exposure: 1
})
renderer.render(scene, camera)
// Call restore() when removing the rig.
```

This adds lights, image-based reflections when no environment exists, shadow settings and tone mapping. Existing materials stay intact. Unlit materials ignore the light rig. Set radius and target to fit your subjects. The browser SDK also exports createScene and createParticles. For Node integration use `import { render } from 'sunless/node'` and `await render(sceneJSON, false, {width:1280, fps:30, review:true})`. The second parameter selects a still when true.

To export arbitrary geometry and motion, adapt a **trusted** standalone browser module like [ribbon.mjs](examples/ribbon.mjs). The default export receives Three.js and the renderer and returns scene, camera, optional lighting options and an optional synchronous update(seconds). Compute poses from absolute time. Use a 16:9 camera. Bundle dependencies into one file, since relative imports from the in-memory module are unavailable. Modules execute JavaScript in a browser and can access the network. Only run code you trust.

```sh
node render.js examples/ribbon.mjs video 1280 5
```

The last argument is duration in seconds. Custom modules are CLI/Node only. The built-in ocean and forest are optional examples. Sunless does not automatically convert an existing MP4, Blender file, arbitrary app or reference clip into an editable scene. No audio mixing, editing timeline or model training is included.


## Claude Code skill and local project memory

Connect the MCP server above and restart it after updates. Open this repository in Claude Code and invoke the [project skill](.claude/skills/sunless/SKILL.md) with a named project.

> /sunless For project woodland, show the forest with gentle wind and a slow push. Compare the beginning and end.

> I prefer the gentler wind. Remember this version for woodland.

> /sunless Use the approved woodland forest look for an eight-second clip.

Other MCP clients can call the same tools directly. Preview tools accept position from 0 to 1. The default is 0.5.

- `save_shot_feedback` records project, scene, width, fps, decision (approved or rejected) and feedback. Use short lowercase project IDs with digits, hyphens or underscores.
- `get_shot_context` takes project and family (scene, forest or ocean). It returns the most recently approved settings and up to five recent reviews. Apply those settings to the next tool call. Rendering alone never changes memory.

Records are plaintext in the Git-ignored .sunless/project-ID.jsonl file beside server.js. Use SUNLESS_MEMORY_DIR to separate installations or users. Anyone with access to the same MCP server can request a known project's reviews. Feedback returned to an agent may reach its AI provider. Remove that project's file to forget its history. This workflow reuses settings without training a model.

## Automatic shot review

Run `node render.js forest.json review 1280` for a reviewed MP4. Review respects the saved mode. For storm rendering first set the ocean mode to final. With MCP, pass `review: true` to any preview or render tool. For example, call `render_forest` with

```json
{"scene":{"mode":"forest","duration":5,"wind":0.6},"width":1280,"fps":24,"review":true}
```

Sunless renders five evenly spaced 640-pixel-wide previews and measures mean luma, contrast and near-black or near-white pixels. It tries up to three rounds of global brightness and contrast adjustments. It keeps a change only if the worst-case penalty drops without a material regression in any sampled frame. One grade applies to the entire shot. The report includes timestamps, measured values, trials and the resulting scene. Set brightness and contrast between 0.5 and 1.5 inside the scene to reproduce a grade with review disabled.

For reviewed MP4s, FFmpeg decodes the output at 160 × 90 grayscale before delivery. Missing frames or nearly uniform frames fail the export. Mean brightness jumps over 24 levels and tone warnings are flagged for inspection. The report is saved alongside the output as a JSON file. Preview reports omit encoded checks.

These thresholds target the included daylight scenes. Leave review off (the default) for intentional extreme grades. This cannot judge artistic quality, detect all flicker or restore detail already lost to clipping. Review never writes project memory.

## Tests and bundled demos

Run `npm test` for the local tests. For GPU, editor and encoder integration tests in PowerShell run

```powershell
$env:RENDER_TEST='1'
npm test
```

The renderer runs locally through Chromium and reports its WebGL device, which may use a software fallback. FFmpeg encodes on CPU. The studio serves allowlisted files on loopback. Local paths and device information returned to a cloud-connected agent may reach its provider.

### Ocean shot

Open [the ocean demo](http://127.0.0.1:4173/ocean) while Studio runs. Try `node render.js draft.json enhance 1280`. MCP tools ocean_draft, enhance_ocean, preview_ocean and render_ocean still work. See the [research notes](video-graphics-research.md).

### Forest shot

Run `node render.js forest.json video 1280` or call `preview_forest` and `render_forest` over MCP. Example arguments

```json
{"scene":{"mode":"forest","style":"natural","duration":5,"wind":0.8,"push":0.7},"width":1280,"fps":24}
```

Wind and camera push range from 0 to 1. Styles are natural, cool and monochrome. The forest is available via CLI and MCP. Studio edits custom scene JSON and links to the ocean demo. The woodland background and perched birds are generated image layers. Three.js animates the 3D leafy branches, particles, perch and camera. Birds have no independent animation. An agent can interpret a reference and select supported settings. There is no automatic video style extraction.
