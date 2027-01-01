# Tideframe · Sunless

An experimental local MCP renderer for an ocean shot and a woodland close-up. Switch between a flat draft and a stylized storm while preserving hull color, camera path and shot duration.

| Draft | Cinematic |
|---|---|
| ![Flat ocean](examples/draft.png) | ![Workboat in rolling waves](examples/final.png) |

## Quick start

Use Git, Node.js 22, Chrome or Edge with WebGL 2, and FFmpeg with libx264 on PATH. Tested on Windows. Set CHROME_PATH if browser discovery fails.

```sh
git clone https://github.com/joshuacllaracay/Sunless.git
cd Sunless
npm ci
npm start
```

Open http://127.0.0.1:4173 and switch to Cinematic. Pause and scrub to compare the same instant. Save scene JSON downloads the settings to your browser's downloads folder. Supply the actual file path when rendering.

```sh
node render.js draft.json preview 640
node render.js draft.json enhance 1280
node render.js "path/to/scene.json" video 1920
```

Preview writes a midpoint PNG. Enhance forces cinematic mode for a silent MP4. Video respects the saved mode. The CLI defaults to 24 fps. Each output gets a unique name in renders/. The source stays unchanged.

## Connect an agent

For a client that uses mcpServers, merge the following entry into its local configuration. Replace the example with the absolute path to server.js and use an absolute Node executable if needed. The client starts the process over stdio. No studio process is required.

```json
{
  "mcpServers": {
    "tideframe": {
      "command": "node",
      "args": ["C:/projects/Sunless/server.js"]
    }
  }
}
```

Try asking your agent

> Get the ocean draft, set the hull to #ff6525, and preview it. Enhance the same shot with waves at 0.8 and rain at 0.3. Render five seconds at 720p and return the local path.

1. Call `ocean_draft` with no arguments to load [draft.json](draft.json).
2. Pass the complete object as `scene` to `enhance_ocean`. It returns a copy with mode set to final. The shader and effect changes happen during rendering.
3. Call `preview_ocean` with scene and optional width. Compare both modes. Returns a local path and WebGL device info. Viewing the PNG requires client file access.
4. Call `render_ocean` with scene, width and fps. Choose 640, 1280 or 1920 pixels wide and 24 or 30 fps. Default is 1280 at 24 fps. Allow a longer client timeout for large jobs.

Use draft or final for mode, six-digit hex for hull and 1–30 whole seconds for duration. Waves, foam, rain and orbit range from 0 to 1. Orbit controls the camera arc. Foam also controls spray. The renderer uses fixed frame times, independent of preview playback speed.

## Claude Code skill and local project memory

Connect the MCP server above and restart it after updates. Open this repository in Claude Code and invoke the [project skill](.claude/skills/sunless/SKILL.md) with a named project.

> /sunless For project woodland, show the forest with gentle wind and a slow push. Compare the beginning and end.

> I prefer the gentler wind. Remember this version for woodland.

> /sunless Use the approved woodland forest look for an eight-second clip.

Other MCP clients can call the same tools directly. Preview tools accept position from 0 to 1. The default is 0.5.

- `save_shot_feedback` records project, scene, width, fps, decision (approved or rejected) and feedback. Use short lowercase project IDs with digits, hyphens or underscores.
- `get_shot_context` takes project and family (forest or ocean). It returns the most recently approved settings and up to five recent reviews. Apply those settings to the next tool call. Rendering alone never changes memory.

Records are plaintext in the Git-ignored .sunless/project-ID.jsonl file beside server.js. Use SUNLESS_MEMORY_DIR to separate installations or users. Anyone with access to the same MCP server can request a known project's reviews. Feedback returned to an agent may reach its AI provider. Remove that project's file to forget its history. This workflow reuses settings without training a model.

## Automatic shot review

Run `node render.js forest.json review 1280` for a reviewed MP4. Review respects the saved mode. For storm rendering first set the ocean mode to final. With MCP, pass `review: true` to any preview or render tool. For example, call `render_forest` with

```json
{"scene":{"mode":"forest","duration":5,"wind":0.6},"width":1280,"fps":24,"review":true}
```

Sunless renders five evenly spaced 640-pixel-wide previews and measures mean luma, contrast and near-black or near-white pixels. It tries up to three rounds of global brightness and contrast adjustments. It keeps a change only if the worst-case penalty drops without a material regression in any sampled frame. One grade applies to the entire shot. The report includes timestamps, measured values, trials and the resulting scene. Set brightness and contrast between 0.5 and 1.5 inside the scene to reproduce a grade with review disabled.

For reviewed MP4s, FFmpeg decodes the output at 160 × 90 grayscale before delivery. Missing frames or nearly uniform frames fail the export. Mean brightness jumps over 24 levels and tone warnings are flagged for inspection. The report is saved alongside the output as a JSON file. Preview reports omit encoded checks.

These thresholds target the included daylight scenes. Leave review off (the default) for intentional extreme grades. This cannot judge artistic quality, detect all flicker or restore detail already lost to clipping. Review never writes project memory.

## Scope and tests

Three.js renders locally through headless Chromium. Check the returned device for hardware acceleration or software fallback. FFmpeg encodes H.264 on CPU. The local server binds to loopback and serves only bundled scene assets. Paths and device details are returned to the calling agent. Its provider may process those details.

This prototype uses procedural waves, approximate hull motion, an angle-dependent sky reflection, particles and a sky gradient. It does not import arbitrary projects or videos, simulate fluid dynamics, trace reflections or compute volumetric lighting. Output appearance varies by device. See the [research plan](video-graphics-research.md).

Run `npm test` for validation, local routing, project memory, quality checks and MCP integration. To also test an unchanged preview and two corrected MP4s in PowerShell run

```powershell
$env:RENDER_TEST='1'
npm test
```



## Forest shot

Run `node render.js forest.json video 1280` or call `preview_forest` and `render_forest` over MCP. Example arguments

```json
{"scene":{"mode":"forest","style":"natural","duration":5,"wind":0.8,"push":0.7},"width":1280,"fps":24}
```

Wind and camera push range from 0 to 1. Styles are natural, cool and monochrome. The forest is available via CLI and MCP. The interactive studio still edits the ocean. The woodland background and perched birds are generated image layers. Three.js animates the 3D leafy branches, particles, perch and camera. Birds have no independent animation. An agent can interpret a reference and select supported settings. There is no automatic video style extraction.
