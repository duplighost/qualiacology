# NIGHTLASH · The Castle — PC Edition 2.8.0

Prepared for Alex's Windows PC and Alienware AW2726DM display, 29 November 2026.

## Starting point

The latest verified existing game was Castle 2.7.0. The public `https://qualiacology.com/nightlash/` build and `C:\Projects\qualiacology\nightlash\index.html` matched byte for byte: 15,721,184 bytes, SHA-256 `818cfb65767c01bfef48761ff01d12874d425caae732e2d095735caaec2f9273`. The editable source was recovered from the latest game source revision, `3efad92c7aded46c2388732f529f41be42d19338`.

This PC edition retains the complete Castle campaign: 46 rooms, 66 reciprocal routes, 18 ordinary enemy types, 12 bosses and 28 optional events. Existing Castle save files remain importable. The website is a separate deployment; this release supplies the local PC edition.

## Visual work

- Shared material detail for marble, timber, iron, stone and cloth, including surface color, normal and roughness information.
- Continuous room-scale floor textures, preventing a complete texture pattern from repeating on every tile.
- Filtered HDR environment highlights, warm lamps against cooler architectural fill, restrained bloom and corrected final color output. “HDR” here describes the internal lighting pipeline; this is not a claim of Windows HDR display output.
- Half-resolution contact shading, 4× multisample edge smoothing and restrained sharpening at the PC ULTRA preset.
- Small shared chamfers on selected furniture and trim, preserving their original bounds and collision behavior.
- Cleaner cutaway stone caps, quieter wood grain and controlled material sheen.
- Directional muzzle fragments, impact sparks, critical-hit flashes and defeat shards. Combat effects use fixed pools of 768 particles and 24 ripples rather than allocating a new mesh and material for each impact.

## Motion and controls

- Presentation interpolation between the unchanged 120 Hz simulation updates. Rendered poses are separate from authoritative collision, damage, weapon sockets and save coordinates.
- Cursor-based mouse aiming: hold the left button and move around Scarlet; holding a direction settles into firing. The original relative drag mode remains selectable.
- Full desktop title, HUD, pause/settings and help presentation, with a readable controls strip.
- PC ULTRA and PC PERFORMANCE presets, render-scale controls, conservative adaptive resolution, adjustable camera shake and an F3 frame-time overlay.
- Time-based HUD and ambient-particle updates, bounded effect resources and guarded render-target resizing.

## Play and source

Launch with `Launch-NIGHTLASH.cmd`; F11 leaves the launcher's fullscreen mode. The launcher uses a dedicated Chrome/Edge profile. The game is a standalone HTML containing its engine, character, textures, levels and procedural audio. It requires WebGL 2 but no internet connection during gameplay.

`README-PC.html` contains controls and save-transfer instructions. `NIGHTLASH-PC-Source.zip` contains the modular source, tests and build scripts. Third-party notices and asset credits accompany the game.

## Validation scope

Hardware testing uses the actual RTX 5070 through Chrome's NVIDIA/ANGLE D3D11 path at fixed native 2560 × 1440 and 100% render scale. Timed comparisons disable adaptive resolution. Native browser pointer and keyboard events exercise controls; QA hooks only prepare scenes and record state. Tests run in isolated browser profiles, without the user's browser saves.

The final visual review checked nine title, room, character, combat and pause views with no JavaScript exceptions, WebGL errors, shader warnings or context loss. A real cursor-hold attack hit a target, and release stopped repeat shots. The room geometry budget remained unchanged rather than being relaxed to accommodate the new details.

These checks cover representative rooms and stress scenarios, source-level campaign regressions, native passage crossings and save behavior. They are not a complete human playthrough of every encounter, and short hardware samples do not guarantee the absence of every future stutter.

## Measured results

Physical test PC: Intel Core Ultra 7 270K Plus, NVIDIA GeForce RTX 5070 12 GB, 32 GB RAM. Display: Alienware AW2726DM, 27-inch class, native 2560 × 1440. Windows was configured at approximately 60 Hz over HDMI during this work.

### Normal 60 Hz browser presentation

PC ULTRA, native 2560 × 1440, fixed 100% render scale, adaptive resolution disabled for measurement. Each scene ran for a 5-second warmup and 30-second sample.

| Scene | Average FPS | p95 frame | p99 frame | Longest frame | Frames >33.33 ms |
|---|---:|---:|---:|---:|---:|
| Title | 59.98 | 16.8 ms | 16.9 ms | 17.0 ms | 0 |
| Grand Hall | 59.98 | 16.8 ms | 16.9 ms | 17.1 ms | 0 |
| Service room | 59.97 | 16.8 ms | 16.9 ms | 17.0 ms | 0 |
| Royal room | 59.98 | 16.8 ms | 16.9 ms | 16.9 ms | 0 |
| 14-actor swinging stress | 59.88 | 16.8 ms | 16.9 ms | 33.4 ms | 1 |
| 14-actor held-fire stress | 59.97 | 16.8 ms | 16.8 ms | 16.9 ms | 0 |

All six timed scenes had zero frames longer than 50 ms and no JavaScript/WebGL errors. The swinging stress sample had one 33.4 ms frame; it is included above, not discarded.

Native keyboard-driven G1 → G2 and A2 → A5 stair-passage crossings both completed, with frame p95/p99/maximum of 16.8 ms and no frame above 33.33 ms. These are two representative transitions, not a measurement of every route.

### Uncapped high-refresh headroom

The following stress samples disabled the browser frame cap, warmed the same 14-actor firing scene for 35 seconds, then measured 30 seconds. These numbers measure headroom in an isolated browser; they are not the refresh rate currently visible on the monitor and do not prove a locked 120 or 240 FPS.

| Preset | Average FPS | p95 frame | p99 frame | Longest frame | Frames >33.33 ms |
|---|---:|---:|---:|---:|---:|
| PC ULTRA | 125.65 | 9.5 ms | 11.3 ms | 38.8 ms | 1 |
| PC PERFORMANCE | 164.24 | 7.6 ms | 8.4 ms | 12.8 ms | 0 |

An earlier fresh-scene uncapped Ultra sample, with only 5 seconds of warmup, averaged 108.30 FPS and included a 130.2 ms maximum frame. Its CPU submission maximum was much higher than in the warm repeat. The data establish a first-use/uncapped limitation, not a specific proven root cause. The normal 60 Hz samples above did not show a comparable long hitch.

PC ULTRA remains the default for the current 60 Hz display. PC PERFORMANCE provides more measured headroom when prioritizing high refresh rates.

### Controls, storage and regression checks

- Native Play, WASD movement, firing, Escape pause/resume, cursor hold and mouse release passed on the PC.
- Installed-file Export, reload/Continue, full browser restart/Continue and Import into a fresh profile preserved the checked campaign state. Ordinary-file reloads had QA access disabled.
- A full 419-test source run passed 418 checks and caught one geometry-budget failure in an earlier broad-bevel snapshot. After reducing the bevel geometry without relaxing the original budget, all 87 affected world, UI, weapon-controller and PC-runtime checks passed. Unaffected checks passed in the full run. The source archive includes the exact test report.
- Render interpolation checks verify that hero/enemy/chain presentation does not mutate authoritative physics and that teleport/room changes snap safely.
- The frame meter retains long stalls; the adaptive governor handles sustained GPU-bound frame delays even when CPU submission is inexpensive.

### Monitor refresh capability

The AW2726DM supports up to 240 Hz through DisplayPort 1.4 and up to 120 Hz through HDMI at its native resolution. The game does not change Windows display settings. Dell specifications:

https://www.dell.com/en-us/shop/alienware-27-240hz-qd-oled-gaming-monitor-aw2726dm/apd/210-bvrc/

The source archive includes detailed JSON reports in `qa/pc/`, with sample scope, timestamps and the exact game hash. Final playable HTML SHA-256:

`62f2482b2431cf8d24e1f0123ccbec7390427d55a095e29efeb1b75d0a0dda7a`
