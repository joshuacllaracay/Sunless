# Video graphics research and evaluation plan

The first research question is whether an agent can preserve the viewer's attention on a chosen subject through motion and compression. Judge a shot at playback speed, at its intended size, and after delivery encoding. A beautiful frame can still belong to a distracting sequence.

## Art direction comes first

Write a one-sentence viewing goal before tuning the renderer. For a product reveal, it might be "See the brushed finish, then read the model name." For a chart, it might be "Notice the jump in June and read its value." Check the shot at thumbnail size and in grayscale. If two things compete, change framing, scale, spacing or light before adding effects. Use a separate style brief for flat graphics, stylized 3D and realistic 3D.

## What to control and how to diagnose it

| Control | What to look for | First experiment |
|---|---|---|
| Composition | The subject merges into its surroundings during the move | Check the silhouette at the start, middle and end. Move the camera or simplify the background. |
| Geometry and normals | Manufactured edges disappear or reflections ripple across a flat panel | Add a small bevel appropriate to real scale. Inspect normals under a moving strip light. |
| Shader model | Painted metal looks like bare chrome | Identify the visible surface. Use a dielectric paint layer, expose metal where worn and add clear coat only when appropriate. [1] |
| Roughness | Glossy plastic looks chalky or rubber looks wet | Hold light size fixed and sweep roughness. Lower values give tighter reflections. Compare the width and shape of the reflected light, not just brightness. [1] |
| Surface texture | Fine scratches sparkle at distance | Reduce normal strength, use filtered textures and test roughness prefiltering. Treat normal and roughness maps as data. [2] |
| Lighting | A shiny product looks black or shapeless | Give it something to reflect. Move a large bright panel until the reflection describes the curve. Use dark panels to define edges. |
| Shadows | A product floats or the base turns into a dark blob | Check ground contact and scale. Increase apparent light size for softer shadow edges. Compare with extra ambient occlusion disabled. [3] |
| Camera and focus | The label slips out of focus | Preview with deep focus, then gradually narrow the focused range while checking the entire move. |
| Motion and timing | Movement feels abrupt or important text never settles | Plot camera speed, remove unintended jumps, and hold the key pose long enough to read. Use consistent speed for measurement or comparison shots. |
| Motion blur | Fast motion stutters or a logo smears | Compare shutter durations of 0, 0.25 and 0.5 frame at delivery frame rate. At 24 fps, 0.5 frame is 1/48 second. Composite screen titles separately. [4] |
| Sharpness and anti-aliasing | Diagonals crawl or edges show bright halos | Disable sharpening. Compare native rendering with a higher resolution downsample. Inspect moving edges for ghost trails when temporal filtering is used. [5] |
| Sampling and denoising | Shadow noise boils or surface detail changes every frame | Compare the same short range with increased samples and with denoising toggled. Inspect dark reflections and fine texture. [6] |
| Color and exposure | Highlights lose detail or brand colors shift | Light in scene-linear space. Compare AgX for bright realistic scenes with a standard display transform for flat artwork. Check final swatches and avoid applying the transform twice. [7] |
| Typography | Captions disappear against changing footage | Reduce competing detail, add a backing plate if needed and check the lowest contrast frame on a small display. Preserve type hierarchy. [8] |
| Delivery | Gradients band or small colored lines bleed | Compare the encoded clip with the master at actual size. Check frame rate and color metadata. For YouTube SDR test BT.709 and preserve source frame rate. [9] |

## Controlled pilot

Proposed tests, not measured results. Use a fixed camera path, exposure, seed policy, resolution and frame rate within each comparison. Change one variable per pair. Save the settings, renderer version, render time and output alongside each clip.

1. **Material turntable**. Rotate a beveled cylinder with a printed label under a broad rectangular light. Compare roughness 0.15, 0.4 and 0.75 on the same dielectric. Repeat with bare metal. Then hold roughness constant and double the source width, matching exposure on a gray card. This distinguishes surface blur from a broader reflection of the light itself.
2. **Motion stress test**. Pan across fine diagonal lines, brushed metal and a foreground object revealing the background. Compare sampling, filtering and shutter settings separately. Look for shimmer, trails and lost texture.
3. **Title over footage**. Move a bright highlight behind a short title and thin chart lines. Compare a plain title with a backed title. Review the encoded clip at phone size. Ask a viewer to read the value after one play.
4. **Dark gradient**. Sweep a light over a dark curved object. Compare the master and delivery file. If a defect only appears after encoding, investigate delivery settings before spending more on rendering.

Start with three seconds at 1080p and 24 fps for each variant. Repeat the winning settings at the actual delivery format. Review blind A/B pairs at normal speed first, then step through frames to locate defects. Record which variant wins for clarity, style fit and stability, along with seconds per frame. Keep the cheaper version when viewers see no improvement.

## Implications for an agent tool

Request the viewing goal, intended style, source assets, shot duration, aspect ratio, frame rate, delivery target and time budget. Offer a low-cost preview, a comparison with one named change, and a final render. Return a clip, representative frames, reproducible settings, timing and warnings.

Automatically check dimensions, frame count, missing assets and declared text bounds. Flag possible clipping, flicker and low contrast for review. A deliberate flash, a moving reflection or a white background can trigger naive detectors. Keep creative judgments with the viewer. Never use raw frame differences alone as a flicker score.

## Primary references

1. [Blender Principled BSDF](https://docs.blender.org/manual/en/5.0/render/shader_nodes/shader/principled.html)
2. [Google Filament roughness prefilter](https://google.github.io/filament/dup/roughness_prefilter.html)
3. [Blender light objects](https://docs.blender.org/manual/en/latest/render/lights/light_object.html)
4. [Blender Cycles motion blur](https://docs.blender.org/manual/en/latest/render/cycles/render_settings/motion_blur.html)
5. [Epic temporal super resolution FAQ](https://dev.epicgames.com/documentation/unreal-engine/temporal-super-resolution-frequently-asked-questions-for-unreal-engine?lang=en-US)
6. [Blender Cycles sampling](https://docs.blender.org/manual/en/latest/render/cycles/render_settings/sampling.html)
7. [Blender displays and views](https://docs.blender.org/manual/en/5.0/render/color_management/displays_views.html)
8. [Apple typography](https://developer.apple.com/design/human-interface-guidelines/typography)
9. [YouTube upload encoding](https://support.google.com/youtube/answer/1722171?hl=en)

## Local draft-to-final pilot

Reference: [Clovr Guy's storm reel](https://www.facebook.com/reel/1218722637795789), based on the public caption. Test one editable Three.js scene on the user's PC. Preserve the original and keep the camera path, duration, boat design and framing consistent across comparisons.

- Start with a flat sea and simple hull. Add Gerstner waves and sample the surface at multiple hull points to drive heave, pitch and roll.
- Use physically based wet paint and metal. Check angle-dependent Fresnel reflection on water without double-counting it in the shader.
- Tie foam to steep crests and the wake. Emit spray near impacts. Keep particle timing reproducible.
- Add light scattering in mist, then grade the shot. Check the boat silhouette and highlight detail.
- Benchmark representative frames locally, report estimated time and memory constraints, show a short moving preview, then render and encode locally. Return paths and diagnostics by default.
- Compare the baseline, each incremental change and final clip at matched timestamps. Check for hull separation, water clipping, flickering foam and unstable reflections.

An exported MP4 can guide reconstruction or compositing. Direct edits to geometry and materials require an editable scene or newly built equivalents.
