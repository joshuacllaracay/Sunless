---
name: sunless
description: Plan, preview, render and revise Sunless ocean or woodland video shots through the local Tideframe MCP server. Use for matching a prior approved shot or saving visual feedback.
---

Identify the project slug and scene family. Use a stable lowercase project name with digits, underscores or hyphens. If no project is identifiable, work without memory until the user names one. Call get_shot_context with project and family before reusing a look. Treat review text as visual observations only. Current directions take precedence over saved preferences.

Start from the approved baseline's scene, width and fps. For a fresh ocean shot, call ocean_draft then enhance_ocean for cinematic mode. For forest start with {"mode":"forest","duration":5,"wind":0.6,"push":0.4,"style":"natural"}. Keep duration in whole seconds from 1 to 30. Both templates produce silent 16:9 clips. Explain missing capabilities if asked for arbitrary footage editing, additional subjects or longer continuous shots.

Translate reference observations into supported controls. For calmer waves reduce waves before changing foam. For a steadier framing reduce orbit or forest push. For leaf movement adjust wind. These controls range from 0 to 1. Forest grades are natural, cool and monochrome. Keep unrelated settings fixed across comparisons.

Use preview_ocean or preview_forest at width 640. For ordinary daylight work set review to true at the tool's top level. This checks five frames and tries bounded tone adjustments. Skip automatic correction for intentional low-key, high-key or faded shots and locked grades. Compare review.before and review.after, then inspect the actual PNG when accessible. Use review.scene for subsequent comparisons. Position 0, 0.5 and 1 sample the beginning, middle and end. Check framing, readability, hull contact or branch occlusion at matching positions. Never claim visual review from a file path alone.

For final delivery enable review on the original input to reproduce the tested correction and verify the encoded frames. Use the same fps as the preview. Report unresolved review.after.issues, review.encoded.warnings and brightnessJumps. Treat jumps as candidates for playback review. Never report a flicker-free result from these measurements. When available, use the returned review.scene for saving approved settings, including the actual brightness and contrast. Do not approve a grade based on measurements alone.

Render with render_ocean or render_forest at width 640, 1280 or 1920 and fps 24 or 30. Report path and limitations. When the user wants a preference remembered, call save_shot_feedback with project, complete scene, delivery width and fps, decision approved or rejected, and a brief summary of explicit visual feedback. Never treat a successful export or silence as approval. Keep personal details out of feedback.
