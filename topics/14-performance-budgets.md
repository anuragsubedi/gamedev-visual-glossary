# Performance & Rendering Budgets

How long a frame may take, what eats that time and memory, and the standard ways to get it back. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Frame Budget
> The milliseconds you have to do all of one frame's work: 16.7 at 60 frames per second.

A game shows a series of still frames. At 60 frames per second (FPS), everything for one frame, from input to physics to drawing, must finish in 16.7 milliseconds. Think in milliseconds: dropping from 60 to 50 FPS costs about 3 ms, while dropping from 30 to 20 costs about 17 ms.

![Bars comparing time per frame: 33.3 ms at 30 FPS, 16.7 ms at 60, 11.1 ms at 90 and 8.3 ms at 120. Higher frame rates leave less time.](../assets/14-performance-budgets/frame-budget.svg)

**Agent Spec:** `budget_ms = 1000 / target_fps` · pick target and lowest device first · leave `10-20%` headroom for spikes and heat · example split at 16.7 ms: gameplay+physics 4, render CPU 4, audio/other 2, spare 6.7; GPU runs in parallel with its own budget · VR: Quest interactive apps need at least 72 FPS (Meta guidance read December 2026) [1] · avoid: optimising by FPS differences.

## CPU-Bound and GPU-Bound
> Which processor is holding the frame back decides which fix will work.

The central processor (CPU) runs game logic and tells the graphics processor (GPU) what to draw; the GPU does the drawing. Whichever takes longer sets the frame time. If the CPU is the slow one, lowering the resolution changes nothing.

```mermaid
flowchart TD
  A[Frame over budget] --> B["Lower the resolution a lot"]
  B --> C{Faster?}
  C -->|Yes| G["GPU-bound: pixels, shaders"]
  C -->|No| D{CPU time high?}
  D -->|Yes| E["CPU-bound: logic, draw calls"]
  D -->|No| F["Check vsync, vertices, profiler"]
```

**Agent Spec:** read per-thread timings: simulation, render submission, GPU; frame time is set by the slower side [2][3] · test: render at `50%` scale; big gain means pixel-bound · disable frame cap and vsync while measuring · mobile: re-test after several minutes of heat · pair with: [Profiling](#profiling) · avoid: cutting polygons before knowing the bottleneck.

## Profiling
> Measure where time and memory actually go before changing anything.

A profiler is a tool that records how long each part of a frame takes. Guesses about slow code are often wrong. Measure, fix the single biggest cost, then measure again, because a new bottleneck usually appears. Always check on the weakest hardware you plan to support.

```mermaid
flowchart TD
  A[Reproduce the slow moment] --> B[Capture a profile]
  B --> C[Pick the biggest cost]
  C --> D[Change one thing]
  D --> E{Under budget?}
  E -->|No| B
  E -->|Yes| F[Record the numbers]
```

**Agent Spec:** capture a release-like build on target hardware · record average, 95th and 99th percentile frame ms, peak memory, draw calls · use a repeatable scene or replay · change one variable per run [2] · tools: engine profiler, GPU frame capture, platform profiler · avoid: editor-only timings; micro-optimising code that is not in the profile.

## Frame Pacing
> Deliver frames at even intervals; a steady 30 can feel smoother than an erratic 45.

Average frame rate hides stutter. A screen refreshes on a fixed beat, so a late frame makes the previous one stay up longer. A game aiming for 30 FPS on a 60 Hz screen can end up showing frames for 49, 16 and 33 ms in turn [4], which looks jerky.

![Two timelines over six screen refreshes. Even: frames A, B and C each last two refreshes. Uneven: A lasts three, B one and C two, about 50, 17 and 33 milliseconds.](../assets/14-performance-budgets/frame-pacing.svg)

**Agent Spec:** choose a rate that divides the refresh rate (60 Hz: 60/30/20; 120 Hz: 120/60/40/30) [4] · use the platform's presentation timing; do not queue frames as fast as possible (adds latency) [4] · track frames over `1.5×` budget · pair with: [Fixed Timestep](08-movement-physics-collision.md#fixed-timestep), [Delta Time](10-architecture-networking.md#delta-time) · avoid: reporting only average FPS.

## Draw Calls
> Each command from the CPU telling the GPU to draw something, with a setup cost.

Drawing 1,000 small objects one at a time can be far slower than drawing the same triangles in a few calls. The expensive part is usually changing settings between calls, such as switching shader or texture [5]. Too many draw calls makes a game CPU-bound.

![Six draw calls, each with a long state-change block and a short draw block, compared with one call that changes state once and submits everything, leaving CPU time free.](../assets/14-performance-budgets/draw-calls.svg)

**Agent Spec:** budget is per device and API, so measure · one dated example, Meta VR guidance read December 2026, busy to light simulation: Quest 2 `80-600` calls and `750k-1M` triangles; Quest 3 `200-1000` and `1.3M-1.8M` [1] · sort opaque draws to reduce state changes; share shaders and materials · shadow passes add calls · pair with: [Batching and Instancing](#batching-and-instancing) · avoid: quoting one universal limit.

## Batching and Instancing
> Two ways to draw many things with fewer calls: merge them, or repeat one mesh many times.

Batching glues different objects that share a material into one larger mesh, so they go to the GPU together. Instancing sends one mesh once, plus a list of positions and colours, and the GPU stamps out copies. A forest of identical trees suits instancing; assorted static rubble suits batching.

![Three shapes drawn separately need three calls. Batching merges the three different shapes into one call. Instancing draws six copies of one triangle in one call.](../assets/14-performance-budgets/batching-and-instancing.svg)

**Agent Spec:** both need shared shader and material state [5] · instancing: same mesh, per-instance transform/tint buffer · static batching: merge at build time; costs memory and coarsens [Culling](#culling), so merge by area, e.g. `10-30 m` chunks · blended objects batch poorly because of draw order; some engines skip auto-instancing them [6] · pair with: [Texture Atlases](#texture-atlases) · verify in a frame capture.

## Overdraw
> The same pixel being shaded again and again, most often by stacked transparent effects.

The GPU pays for every layer it shades. Ten overlapping smoke sprites filling the screen mean ten times the pixel work, even though the player sees one picture. This is called a fill-rate limit, and large soft particles are the usual cause.

![Heat map of 24 overlapping soft particles. Outer areas are shaded once or twice, while the crowded middle is shaded up to eight or more times. A colour key gives the counts.](../assets/14-performance-budgets/overdraw.svg)

**Agent Spec:** cost ≈ `covered_pixels × layers × shader_cost` · view an overdraw/heat-map mode · fixes: fewer, tighter sprites; cap screen coverage near camera; opaque front to back; low-resolution particle buffer for soft effects [7] · UI: hide fully covered layers · pair with: [Particles and VFX](01-visuals-lighting-shaders.md#particles-and-vfx) · avoid: big quads that are mostly empty.

## Culling
> Skip objects the camera cannot see so no time is spent drawing them.

Frustum culling drops things outside the camera's view cone. Occlusion culling drops things hidden behind walls. Distance culling drops tiny faraway props. Engines often do the first automatically. The others need setup, and the test itself costs time, so it must save more than it spends.

![Top view of a camera's view cone with a wall. Green dots inside the view are drawn, dashed circles outside it are skipped, and red squares hidden behind the wall are occluded.](../assets/14-performance-budgets/culling.svg)

![Wireframe view of a level twice: without occlusion culling a red ball hidden behind a wall is still drawn; with it the ball is skipped.](../assets/14-performance-budgets/examples/occlusion-culling.jpg)

*Real example: wireframe view without (left) and with occlusion culling (right): the hidden red ball is no longer drawn. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/occlusion_culling.html), CC BY 3.0.*

**Agent Spec:** order: distance → frustum (bounding volume vs 6 planes) → occlusion · occlusion pays off indoors with large blockers, little in open fields; software occluder rasterising costs CPU [8] · backface culling on closed meshes · 2D: skip off-screen sprites and tiles with `1` tile margin · keep shadow casters that are off screen · pair with: [Spatial Partitioning](#spatial-partitioning).

## Level of Detail
> Swap in simpler versions of things as they get smaller on screen.

A statue 200 metres away covers a few dozen pixels, so its thousands of triangles are wasted. Level of detail (LOD) keeps several versions of a model and picks one by size on screen. The same idea applies to animation rate, AI updates and effects.

![One sphere at three detail levels with 320, 120 and 36 triangles. Shown at their on-screen sizes from near to far, the coarse ones are too small for the difference to matter.](../assets/14-performance-budgets/level-of-detail.svg)

![One sailing ship as three wireframes: the base mesh is densely covered in lines, the medium version has fewer, and the distant version is sparse.](../assets/14-performance-budgets/examples/ship-wireframe.jpg)

*Real example: one ship at three levels of detail, shown as wireframes. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/mesh_lod.html), CC BY 3.0.*

**Agent Spec:** select by projected screen size or error, not raw distance · typical steps halve triangles or better; one engine's automatic default allows about `1 px` of error [9] · hysteresis `5-15%` to stop flicker; optional cross-fade · very far: impostor (flat picture) or merged proxy · also lower animation and AI tick rates · avoid: LODs that change the silhouette visibly.

## Mipmaps
> Pre-shrunk copies of a texture that stop distant surfaces shimmering and save bandwidth.

When a detailed texture is viewed far away, each screen pixel covers many texture pixels, and sampling just one gives sparkling noise. A mipmap chain stores half-size, quarter-size and smaller versions, and the GPU picks the one that fits. The chain adds about a third more memory [10].

![A checkerboard floor receding into distance: without filtering the far rows break into noisy patterns; filtered, they fade to even grey. Below, a mip chain of halving squares, adding 33% memory.](../assets/14-performance-budgets/mipmaps.svg)

**Agent Spec:** levels: halve each side down to 1×1 · enable for 3D and any sprite drawn below native size; skip for fixed-size UI and unzoomed pixel art [10] · trilinear blends levels; anisotropic `2-8×` keeps floors sharp at higher cost [10] · atlases need extra padding per mip level · avoid: missing mips on large world textures.

## Texture Atlases
> Pack many images into one large texture so they can be drawn together.

Switching textures between objects tends to break batching. An atlas, or sprite sheet, puts many sprites or surface images side by side in one file, and each object uses its own rectangle. Leave a margin around each, or smoothing can pull in a neighbour's colour as a faint fringe.

![Four sprites packed into one texture. Without padding, a filtered sample at a sprite's edge also picks up the neighbouring orange. With edge pixels repeated outwards, it stays blue.](../assets/14-performance-budgets/texture-atlases.svg)

![One large image packed with platformer art: coloured ground strips, plants, gems, blocks and small icons arranged in a grid.](../assets/14-performance-budgets/examples/platformer-atlas.jpg)

*Real example: a whole platformer art set, by Kenney, packed into one texture. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/2d/using_tilesets.html), CC BY 3.0.*

**Agent Spec:** group by what appears on screen together · `page: 2048-4096 px` · extrude edge pixels and add shape padding [11]; start at `2 px`, more with mipmaps · atlases help draws share a texture [10] · repeat/tiling textures cannot use plain atlas UVs; use texture arrays where supported · avoid: one giant atlas that loads unused art.

## Texture Memory and Compression
> GPU memory depends on pixel count and format, not on how small the image file is.

A 2048×2048 image saved as a small PNG still unpacks to 16 MiB on the GPU. GPU block formats stay compressed in memory and are read directly, cutting that to a quarter or less, with some quality loss. Texture memory is often a game's largest budget.

![Memory for one 2048 square texture: uncompressed RGBA8 16 MiB, BC7 or ASTC 4×4 4 MiB, BC1 2 MiB, ASTC 8×8 1 MiB. Mipmaps add a third to each.](../assets/14-performance-budgets/texture-memory-and-compression.svg)

**Agent Spec:** `bytes = width × height × bpp/8`, `×1.33` with mips [10] · per 4×4 block: BC1 8 bytes, BC3/BC5/BC7 16 [12] · ASTC: 16 bytes per block, 4×4 to 12×12 = 8 to 0.89 bpp [13] · desktop/console: BC; mobile: ASTC, ETC2 fallback [10] · normals: two-channel format; data maps linear · avoid: uncompressed by default; block compression on pixel art.

## Object Pooling
> Create a set of objects once and reuse them instead of creating and destroying constantly.

A shooter may spawn hundreds of bullets a second. Creating and freeing each one can cause pauses, especially in languages with a garbage collector (automatic memory cleanup). A pool keeps spare bullets switched off and hands one out when needed.

```mermaid
stateDiagram-v2
  [*] --> Free: preallocate
  Free --> Active: acquire and reset
  Active --> Free: release
  Active --> Active: pool empty, recycle oldest
```

**Agent Spec:** `acquire()` pops a free list, `release()` pushes; O(1) · size from measured peak `+20-30%` · choose the full-pool policy: skip, recycle oldest or grow [14] · reset every field, timers and listeners on reuse; clear references on release [14] · pool bullets, particles, damage numbers, audio voices · avoid: pooling rare objects; double release.

## Spatial Partitioning
> Sort objects by position so you only compare things that are near each other.

Checking every object against every other grows with the square of the count: 1,000 objects give about 500,000 pairs. Dividing the world into cells means a bullet only tests what shares its neighbourhood. A grid is simplest; a quadtree (2D) or octree (3D) splits crowded areas further.

![A quadtree over 70 dots, with smaller cells where dots cluster. A circular search touches only a few cells, so 9 objects are checked instead of 70.](../assets/14-performance-budgets/spatial-partitioning.svg)

**Agent Spec:** grid: `cell = floor(pos / size)`, `size ≈` typical query diameter; hash for unbounded worlds · tree: split above `4-16` items, max depth `6-8` · BVH suits uneven sizes and rays · update only moved objects · skip it for small counts [15] · pair with: [Overlap Tests](08-movement-physics-collision.md#overlap-tests) · avoid: cells so small that objects span many.

## Dynamic Resolution and Upscaling
> Render fewer pixels when the GPU is busy, then scale the picture up.

Pixel work grows with resolution, so drawing at 75% width and height shades only 56% of the pixels. Dynamic resolution changes that scale on the fly to hold the frame rate [16]. Upscalers reconstruct a sharper image, but neither helps a CPU-bound game.

![A simulated timeline: when a heavy scene begins, GPU time jumps above the 16.7 ms budget, render scale drops and GPU time comes back under. Scale recovers when the scene ends.](../assets/14-performance-budgets/dynamic-resolution-and-upscaling.svg)

**Agent Spec:** `scale_target = scale × sqrt(target_ms / gpu_ms)` per axis; clamp `0.5-1.0`; smooth; keep UI native · temporal upscalers need colour, depth, motion vectors and camera jitter [17] · FSR 2 per-axis factors 1.5, 1.7, 2.0, 3.0; texture mip bias `log2(render/display) − 1` [17] · avoid: scaling pixel art; reacting to single-frame spikes.

## Streaming and Loading
> Bring content into memory shortly before it is needed, without freezing the game.

Large worlds do not fit in memory at once. Streaming loads nearby areas and drops distant ones while play continues. Loading in the background keeps the screen responsive [19]. Mipmap streaming does the same for textures, holding only the detail levels the camera needs [18].

![A map of chunks around a player. Chunks inside the inner circle load; chunks between the inner and outer circles stay if already loaded; chunks beyond the outer circle unload.](../assets/14-performance-budgets/streaming-and-loading.svg)

**Agent Spec:** load if `dist < R_load`; unload if `dist > R_keep`, `R_keep ≈ 1.25-1.5 × R_load` (hysteresis) · prioritise by distance and velocity · read and decode off the main thread [19]; spread activation over frames, `2-4 ms` each · always have a fallback (low LOD, loading screen) · avoid: synchronous loads during play; hitches from first-use shader compilation.

## References

1. [Meta, *Unity performance* guidance (read December 2026)](https://developers.meta.com/vr/documentation/unity/unity-perf/)
2. [Godot docs, *General optimization tips*](https://docs.godotengine.org/en/stable/tutorials/performance/general_optimization.html)
3. [Unreal Engine docs, *Stat commands*](https://dev.epicgames.com/documentation/en-us/unreal-engine/stat-commands-in-unreal-engine)
4. [Android Developers, *Frame Pacing library*](https://developer.android.com/games/sdk/frame-pacing)
5. [Unity manual, *Optimizing draw calls*](https://docs.unity.com/en-us/engine/current/manual/analysis/graphics-performance-profiling/reduce-draw-calls/optimizing-draw-calls)
6. [Godot docs, *Optimizing 3D performance*](https://docs.godotengine.org/en/stable/tutorials/performance/optimizing_3d_performance.html)
7. [Iain Cantlay, *High-Speed, Off-Screen Particles* (GPU Gems 3)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles)
8. [Godot docs, *Occlusion culling*](https://docs.godotengine.org/en/stable/tutorials/3d/occlusion_culling.html)
9. [Godot docs, *Mesh level of detail*](https://docs.godotengine.org/en/stable/tutorials/3d/mesh_lod.html)
10. [Android Developers, *Textures*](https://developer.android.com/games/optimize/textures)
11. [TexturePacker docs, *Texture settings*](https://www.codeandweb.com/texturepacker/documentation/texture-settings)
12. [Microsoft Learn, *Texture block compression in Direct3D 11*](https://learn.microsoft.com/en-us/windows/win32/direct3d11/texture-block-compression-in-direct3d-11)
13. [Arm, *ASTC format overview*](https://github.com/ARM-software/astc-encoder/blob/main/Docs/FormatOverview.md)
14. [Robert Nystrom, *Object Pool* (Game Programming Patterns)](https://gameprogrammingpatterns.com/object-pool.html)
15. [Robert Nystrom, *Spatial Partition* (Game Programming Patterns)](https://gameprogrammingpatterns.com/spatial-partition.html)
16. [Unity manual, *Dynamic resolution*](https://docs.unity.com/en-us/engine/6000.0/manual/cameras/resolution-scale/dynamic-resolution)
17. [AMD GPUOpen, *FidelityFX Super Resolution 2 README*](https://github.com/GPUOpen-Effects/FidelityFX-FSR2/blob/master/README.md)
18. [Unity manual, *Texture streaming*](https://docs.unity.com/en-us/engine/6000.0/manual/materials-and-shaders/textures/texture-loading/texture-streaming)
19. [Godot docs, *Background loading*](https://docs.godotengine.org/en/stable/tutorials/io/background_loading.html)
