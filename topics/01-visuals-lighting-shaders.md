# Visuals, Lighting & Shaders

How a game turns shapes, lights and colour into a picture, and the effects that give it a look. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Rendering Pipeline
> The chain of steps that turns 3D points or 2D sprites into the coloured pixels on screen.

Every frame, the graphics processor (GPU) takes corner points called vertices, works out where they land on screen, fills the triangles between them with candidate pixels called fragments, and colours each one. Knowing the order helps you place an effect: waving grass moves vertices, while a glow tint changes fragments.

```mermaid
flowchart TD
  A[Mesh or sprite vertices] --> B["Vertex shader: place them"]
  B --> C["Rasteriser: triangles to fragments"]
  C --> D["Fragment shader: colour them"]
  D --> E[Depth test and blending]
  E --> F[Frame on screen]
```

**Agent Spec:** order: vertex stage (per vertex, model → clip space) → rasterise → fragment stage (per covered pixel) → depth/stencil test → blend; hardware may run depth tests early · put per-object maths on CPU, per-vertex next, per-pixel last · 2D sprites use the same path with two triangles each · avoid: per-pixel work that could be done per vertex; assuming draw order matters for opaque 3D with depth testing.

## Shaders and Materials
> A shader is a small program run by the GPU; a material is one set of settings for it.

The shader holds the recipe, such as "light a surface and tint it". A material supplies the ingredients: textures, colours and numbers. One shader can therefore serve a rusty barrel, a red barrel and a gold statue. Sharing shaders and materials also helps performance.

```mermaid
flowchart TD
  S["One shader: the recipe"] --> M1["Material: rusty iron"]
  S --> M2["Material: red paint"]
  S --> M3["Material: gold"]
  M1 --> O1[Barrels]
  M2 --> O2[Doors]
  M3 --> O3[Statue]
```

![Rendered brick cube twice: with lighting its faces differ in brightness and look solid; without lighting all faces are equally bright and look flat.](../assets/01-visuals-lighting-shaders/examples/shaded-and-unshaded.jpg)

*Real example: the same brick texture with and without lighting in its shader. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html), CC BY 3.0.*

**Agent Spec:** inputs: per-vertex attributes, uniforms (constant per draw), textures · hard threshold `step(edge, x)`; soft edge `smoothstep(e0, e1, x) = t²(3−2t)` where `t = clamp((x−e0)/(e1−e0), 0, 1)` · variants multiply compile time and memory, so limit feature toggles · pair with: [Batching and Instancing](14-performance-budgets.md#batching-and-instancing) · avoid: a unique material per object when a per-instance parameter would do.

## Light Types
> Directional, point, spot and ambient lights: where light comes from and how far it reaches.

A directional light acts like the sun, with parallel rays everywhere. A point light is a bare bulb that fades with distance. A spot light is a torch: a point light limited to a cone. Ambient light is a flat fill that stops unlit areas going pure black.

![Four panels. Directional: parallel arrows light the whole floor evenly. Point: a bright dot whose glow fades in all directions. Spot: a soft-edged cone shining downward. Ambient: the same dim colour everywhere with no direction.](../assets/01-visuals-lighting-shaders/light-types.svg)

![Grey 3D shapes around a light bulb icon: surfaces facing the bulb are bright and brightness fades with distance.](../assets/01-visuals-lighting-shaders/examples/point-light.jpg)

*Real example: a point light brightens what is near it and faces it. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/lights_and_shadows.html), CC BY 3.0.*

**Agent Spec:** directional: `direction`, illuminance · point/spot: `position, intensity, radius r` · classic falloff `1/(Kc + Kl·d + Kq·d²)` [1], or physical `I/max(d², 0.01²) · clamp(1−(d/r)⁴, 0, 1)²`, d in m [2] · spot: smooth between cosines of inner and outer angles [1] · physical units: sun ≈ 100000 lux, sky ≈ 20000, full moon ≈ 1 [2]; point `I = lumens/4π` [2] · avoid: unbounded radii; shadows on every light.

## Diffuse, Specular and Fresnel
> Matte scatter, shiny highlight, and stronger reflection at glancing angles.

Diffuse light scatters evenly and shows the surface's own colour. Specular light bounces like a mirror and makes the bright spot. Fresnel (say "fre-NEL") means surfaces reflect more when seen almost edge-on, which is why a calm lake is see-through at your feet and mirror-like far away.

![Four computed spheres: diffuse shows soft matte blue shading; specular shows only a small white highlight; Fresnel shows only a bright ring at the edge; the fourth adds all three into a glossy blue ball.](../assets/01-visuals-lighting-shaders/diffuse-specular-fresnel.svg)

**Agent Spec:** linear space · diffuse `albedo/π · max(N·L, 0)` [3] · simple specular `pow(max(N·H, 0), shininess)`, `H = normalize(L+V)`, `shininess: 8-256` · Schlick Fresnel `F = F0 + (1−F0)(1−V·H)⁵` · non-metals `F0 ≈ 0.04` linear [3] · avoid: specular on the side facing away from the light; unclamped dot products.

## Physically Based Rendering
> A shading model (PBR) where materials follow real light behaviour, so they look right in any lighting.

Instead of painting highlights by hand, you describe the material with a few values. Base colour is the surface's own colour, metallic says whether it is metal, and roughness says how polished it is. The shader never reflects more light than arrives. Metallic is a yes-or-no property, so avoid using it as a "shininess" slider.

![Two rows of computed spheres. Top row is red non-metal, bottom row gold metal, at roughness 0.1, 0.35, 0.6 and 0.9. Low roughness gives sharp highlights and reflections; high roughness spreads them out. Metal reflections are tinted gold; non-metal highlights stay white.](../assets/01-visuals-lighting-shaders/physically-based-rendering.svg)

![Two rows of blue spheres. Top: metallic rises from 0 to 1 and the sphere turns into a mirror. Bottom: roughness rises from 0 to 1 and sharp reflections blur into a soft, dull surface.](../assets/01-visuals-lighting-shaders/examples/metallic-and-roughness.jpg)

*Real example: metallic from 0 to 1 (top) and roughness from 0 to 1 (bottom). Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html), CC BY 3.0.*

**Agent Spec:** specular `D·F·G / (4(N·V)(N·L))` [3] · `F0 = mix(0.04, baseColor, metallic)` in linear [3]; `alpha = roughness²` [2] · `metallic`: 0 or 1; blends only at transitions [2] · baseColor 8-bit sRGB: non-metal 50-240, metal 170-255 [2] · needs image-based (environment) lighting or metals look black · avoid: shadows painted into base colour; mixing sRGB and linear reference values.

## Normal Maps
> A texture that bends the lighting direction per pixel to fake fine detail on a flat surface.

A normal is the arrow pointing straight out of a surface, and lighting depends on it. A normal map stores a different arrow for each texture pixel, so a flat wall can catch light as if it had rivets and mortar. The outline of the object does not change, and close-up side views reveal the trick.

![A flat grey tile next to the same tile with a normal map, which appears to have five raised round bumps. Side views below show both surfaces are completely flat; only the normal arrows tilt on the second.](../assets/01-visuals-lighting-shaders/normal-maps.svg)

![Two rendered brick cubes with the same shape: the plain one looks flat, the one with a normal map shows raised bricks with shaded mortar gaps.](../assets/01-visuals-lighting-shaders/examples/brick-normal-map.jpg)

*Real example: the same cube without and with a normal map. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html), CC BY 3.0.*

**Agent Spec:** tangent-space decode `n = normalize(rgb*2 − 1)` · import as data (linear), never sRGB [4] · check the green-channel convention (up vs down) · needs vertex tangents in 3D; 2D sprites need a map plus [2D Lighting](#2d-lighting) · renormalise after blending or mip filtering · avoid: expecting silhouette or shadow-outline changes; use geometry for large shapes.

## Linear and sRGB Colour
> Do lighting maths on linear light values, then convert to sRGB once for the screen.

Image files store colour in sRGB, a curve that spends more steps on dark tones. The numbers are not amounts of light: sRGB 128 emits about 22% of white's light, not 50%. Adding or blending those numbers directly gives muddy mixes and harsh lighting. Convert to linear light, compute, then convert back.

![Two red-to-green blends. Blending the stored sRGB numbers gives a dark muddy middle; blending in linear light gives a bright yellow middle. Two grey squares show sRGB 128 is 22% of the light and sRGB 188 is 50%.](../assets/01-visuals-lighting-shaders/linear-and-srgb-colour.svg)

**Agent Spec:** colour textures: sRGB → linear on sample; data maps (normal, roughness, masks): linear [5] · shade and blend in linear · encode once, as the last step after tone mapping [5] · approximation `pow(c, 2.2)` / `pow(c, 1/2.2)` [5] · label every colour constant sRGB or linear · avoid: correcting twice [5]; colour textures marked as data.

## Shadow Mapping
> Render depth from the light's view, then check whether each pixel is farther than what the light saw.

The first pass stores how far the light can see in each direction. The second asks, for every pixel, whether something nearer to the light is in the way. The stored map is coarse, so a small offset called bias is needed. Too little causes striped "shadow acne"; too much makes shadows float free, called peter-panning.

![Three side views of a thin post lit from above left. With good bias the floor is clean and the shadow starts at the post. With no bias the whole floor is striped. With too much bias a lit gap separates the post from its shadow.](../assets/01-visuals-lighting-shaders/shadow-mapping.svg)

![Blue cubes and spheres rendered twice: with bias too low, thin stripes of false shadow cover the lit surfaces; with good bias the surfaces are clean.](../assets/01-visuals-lighting-shaders/examples/shadow-bias.jpg)

*Real example: shadow bias too low (striped surfaces, left) and corrected. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/lights_and_shadows.html), CC BY 3.0.*

**Agent Spec:** shadowed if `receiver_depth > map_depth + bias` · use slope-scaled bias; fit near/far planes tightly [6] · soften with percentage-closer filtering (average several comparisons) · large outdoor views: cascaded shadow maps; stop shimmer by moving the light projection in whole-texel steps [6] · `map_size: 1024-4096 px` · avoid: hiding acne with huge bias; shadow casting on lights that do not need it.

## Ambient Occlusion
> Darkening in creases and contact points, where less surrounding light can reach.

Look into the corner of a room: it is a little darker than the open wall. Ambient occlusion (AO) adds that cue, which makes objects feel planted on the ground. It can be baked into a texture ahead of time or estimated each frame from the depth buffer (screen-space AO, or SSAO).

![The same two boxes against a wall, without and with ambient occlusion. With it, soft darkening appears where boxes meet the wall, floor and each other, so they look grounded.](../assets/01-visuals-lighting-shaders/ambient-occlusion.svg)

**Agent Spec:** multiply the ambient/indirect term only, not direct light · SSAO: sample a hemisphere along the normal, compare depths, blur · a tutorial setup uses `samples: 64` (heavy; try fewer), `radius: 0.5`, `bias: 0.025` in view units, `4×4` blur [7] · screen-space AO misses off-screen occluders · 2D: paint soft contact shadows · avoid: large radii that draw dark halos.

## Global Illumination
> Light that bounces off one surface and lights another.

With direct light only, anything the lamp cannot see is black, or flat ambient grey. Real rooms are filled by bounced light, and a red wall tints the floor beside it. Global illumination (GI) simulates this. It is expensive, so games often calculate it ahead of time into lightmaps (textures of stored lighting) or sample it from probes.

![A red wall, floor and box lit from one side. With direct light only the shadows are black and the floor is neutral. With bounced light the shadows lift and the floor and box turn reddish near the wall.](../assets/01-visuals-lighting-shaders/global-illumination.svg)

![One room rendered twice: without global illumination the shaded walls are a flat even blue-grey; with it, yellow light bounces onto nearby walls and corners grow darker.](../assets/01-visuals-lighting-shaders/examples/bounce-light.jpg)

*Real example: no global illumination (left) and bounced light (right). Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/introduction_to_global_illumination.html), CC BY 3.0.*

**Agent Spec:** options: baked lightmaps (static geometry, cheapest at run time) · light probes for moving objects · reflection probes for specular · real-time voxel, distance-field or screen-space GI for changing scenes; cost and support differ by engine and tier [8] · mobile/low end: bake · avoid: assuming emissive materials light their surroundings; unlit moving objects in a lightmapped room.

## Tone Mapping and Exposure
> Exposure sets overall brightness; tone mapping squeezes very bright values into what a screen can show.

A lit scene can hold values far above the screen's maximum, like the sun beside a candle. Cutting them off turns bright areas into flat white patches. A tone curve rolls them off smoothly instead. Exposure is the camera-like brightness control applied before the curve.

![A graph of input brightness 0 to 6 against output. Clipping rises in a straight line then flattens at 1; Reinhard and exposure curves bend gently. Grey strips show clipping loses all bright detail early while the curves keep shades.](../assets/01-visuals-lighting-shaders/tone-mapping-and-exposure.svg)

**Agent Spec:** HDR (float) buffer → exposure → tone curve → sRGB encode · Reinhard `c/(1+c)`; exposure curve `1 − exp(−c·exposure)` [9] · camera style `EV100 = log2(N²/t) − log2(ISO/100)` [2] · filmic ACES gives high contrast and desaturates brights; AgX holds hue better at higher cost [10] · tune on final output · avoid: tone mapping twice; calling it colour grading.

## Post-Processing
> Effects applied to the finished picture, such as bloom, colour grading and depth of field.

After the scene is drawn, full-screen passes can alter the whole image: bloom spreads glow around bright spots, depth of field blurs out-of-focus areas, and grading shifts the mood. They are cheap to add in an editor but each one costs time every frame, mostly in proportion to screen resolution.

```mermaid
flowchart TD
  A["Lit scene, HDR"] --> B[Depth of field]
  B --> C[Auto exposure]
  C --> D[Bloom]
  D --> E[Tone map]
  E --> F[Colour adjustments]
  F --> G[UI on top]
```

![Glossy rings rendered twice: the original has cool pinks and greys, the colour-graded version is shifted to warm yellow and brown tones.](../assets/01-visuals-lighting-shaders/examples/colour-grading.jpg)

*Real example: colour grading with a lookup table, applied to the finished picture. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/environment_and_post_processing.html), CC BY 3.0.*

**Agent Spec:** one common order: depth of field → auto exposure → glow → tonemap → adjustments [10], then UI · bloom `threshold: 1.0` linear HDR [10], blur a downsampled chain, add back · expose each effect as a toggle; motion blur, shake and aberration need off switches ([Motion Comfort](13-accessibility-comfort.md#motion-comfort)) · avoid: blurring the UI; stacking full-resolution passes on mobile.

## Transparency and Blending
> How see-through pixels combine with what is behind them.

Alpha blending mixes a new colour over the old one, so draw order matters: far things first. Alpha cutout keeps or discards each pixel entirely, good for leaves but hard-edged. Additive blending only brightens, which suits fire and magic. Large stacks of transparent layers are a common cause of [Overdraw](14-performance-budgets.md#overdraw).

![Two overlapping panes drawn far first mix correctly; drawn near first with depth writing, the far pane disappears behind the near one. Below, a red disc with cutout has a hard edge, alpha blend fades softly, additive brightens the backdrop.](../assets/01-visuals-lighting-shaders/transparency-and-blending.svg)

![A green ring, a pink ball and a blue ball rendered twice: sorted wrongly, the ring covers balls that are really in front of it; sorted correctly, the balls cover the ring.](../assets/01-visuals-lighting-shaders/examples/transparency-sorting.jpg)

*Real example: the same objects, drawn with a transparent material, in the wrong and right order. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/3d_rendering_limitations.html), CC BY 3.0.*

**Agent Spec:** straight: `out = src·a + dst·(1−a)` · premultiplied: `out = src + dst·(1−a)` (better filtering) · additive: `out = dst + src·a` · order: opaque, cutout, then blended back to front with depth write off · cutout/discard can reduce early depth rejection [11]; one mobile GPU vendor advises blending instead [12], so profile · avoid: blending opaque objects; relying on per-object sorting for intersecting meshes.

## Value Contrast and Silhouette
> Make important things readable by their brightness and outline shape, before colour or detail.

Value means how light or dark a colour is. Two colours with different hues but equal value merge when seen quickly, in greyscale or by some colour-blind players. Team Fortress 2 was designed so classes read by distinct silhouettes, with the strongest contrast near the held weapon [13].

![A red hero on green and blue scenery is visible in colour. Converted to greyscale the hero almost vanishes. With a dark muted background and a near-white hero, the figure stands out clearly.](../assets/01-visuals-lighting-shaders/value-contrast-and-silhouette.svg)

**Agent Spec:** test: render greyscale at gameplay size, and as flat black silhouettes; roles must stay distinct · reserve the highest contrast and saturation for player, threats, pickups · keep backgrounds low-contrast; separate layers by value, [Fog and Atmospheric Depth](#fog-and-atmospheric-depth) or [Rim Light](#rim-light) · pair with: [Colour Independence](13-accessibility-comfort.md#colour-independence) · avoid: judging on zoomed art; VFX that bury telegraphs.

## Particles and VFX
> Many small short-lived sprites or meshes that together make sparks, smoke, rain and magic.

A particle system has an emitter that spawns particles, each with a position, speed, lifetime, size and colour. Changing these over each particle's life does most of the work: a spark starts bright and large, then shrinks and fades. VFX means visual effects in general.

![One burst at three times. At 0.08 seconds a tight bright yellow cluster; at 0.35 seconds it has spread and turned orange; at 0.72 seconds a few small faint red dots are falling.](../assets/01-visuals-lighting-shaders/particles-and-vfx.svg)

**Agent Spec:** per particle: `pos, vel, age, life: 0.2-2 s, size(t), colour(t)`; `vel += gravity·dt` · emit by burst or rate/s; hard cap alive count; [pool](14-performance-budgets.md#object-pooling) them · soft particles fade alpha near scene depth; big soft effects can render to a half or quarter resolution buffer [14] · avoid: many large overlapping quads; effects that hide gameplay.

## Toon Shading
> Lighting snapped into a few flat bands for a cartoon look (also called cel shading).

Normal shading fades smoothly from light to dark. Toon shading rounds that fade into two or three steps, imitating hand-drawn animation. A crisp highlight and an outline usually complete the style. It keeps shapes readable, though very thin bands can flicker on moving surfaces.

![Three spheres: smooth shading, two flat bands and three flat bands, each with a highlight. Small graphs beneath show a straight ramp, one step and two steps of brightness against angle to the light.](../assets/01-visuals-lighting-shaders/toon-shading.svg)

**Agent Spec:** `d = max(N·L, 0)`; two bands `smoothstep(0, 0.01, d)` [15], or sample a 1D ramp texture for more · threshold specular too (e.g. `smoothstep(0.005, 0.01, s)`) [15] · widen edges by screen derivative to stop aliasing · apply shadow attenuation before banding · pair with: [Outlines](#outlines), [Rim Light](#rim-light) · avoid: bloom and soft AO that erase flat shapes.

## Outlines
> Dark lines around shapes that separate them from the background.

Two common methods exist. The inverted hull draws a second, slightly inflated copy of the model showing only its inside faces, so a rim peeks out. Edge detection scans the finished depth and surface directions for sudden jumps, so it also finds lines inside the shape.

![A cube on a grey field three ways: with no outline; with an inverted hull outline around the outer silhouette only; with edge detection, which also draws the three inner edges between faces.](../assets/01-visuals-lighting-shaders/outlines.svg)

**Agent Spec:** hull: extrude along smoothed normals, cull front faces, draw unlit [16]; scale width by distance for constant pixels · screen-space: Roberts cross on depth and normals, threshold each, combine with max; raise depth threshold at grazing angles [17] · `width: 1-4 px` at 1080p · 2D: draw the sprite offset in 4-8 directions or dilate alpha · avoid: hull on hard edges with split normals (gaps).

## Rim Light
> A bright edge on the side of an object, used to lift it off a dark background.

Film lighting often places a lamp behind an actor to trace their outline. Games fake it in the shader: the more a surface faces sideways to the camera, the brighter it gets. It helps a dark character stay visible in a dark cave without brightening the whole scene.

![Three spheres: a dark blue ball barely visible on a dark backdrop; the rim term alone, a cyan ring; and their sum, where the ball's outline is now clear.](../assets/01-visuals-lighting-shaders/rim-light.svg)

**Agent Spec:** `rim = pow(1 − clamp(N·V, 0, 1), power: 2-5) * colour * strength` · add as emission · optional: multiply by `max(N·L, 0)` or a threshold to light one side only [15] · flash it for selection or damage feedback · flat or hard-edged faces get uniform patches, so it suits rounded meshes · 2D: paint a rim or derive from a normal map · avoid: rim on floors and walls.

## Dissolve
> Make an object burn away or appear by hiding pixels in a noise pattern.

Each pixel compares a value from a noise texture with a rising threshold; pixels below it are not drawn. Tinting a thin band just above the threshold gives a glowing, burning edge. It is a popular effect for deaths, teleports and spawning, and it needs only one animated number.

![Four stages of a blue square dissolving at amounts 0, 0.3, 0.55 and 0.75. Ragged noise-shaped holes grow, each bordered by a thin yellow and orange glowing edge.](../assets/01-visuals-lighting-shaders/dissolve.svg)

**Agent Spec:** `n = noise(uv*scale)`; `discard if n < amount`; `emit = edge_colour if n < amount + line` · `line: 0.02-0.1` (one tutorial: 0.1, range 0-0.2) [18] · animate `amount 0→1` over `0.3-1.5 s` · at amount 0 disable the edge · handle shadow pass with the same discard · discard can affect early depth testing [11], so swap the material only while dissolving.

## Stylised Water
> Cartoon water built from depth colour, moving noise and foam where it meets things.

Convincing toon water needs no fluid simulation. Colour shifts from light to dark with depth, two scrolling noise patterns suggest waves, and white foam appears wherever the water is very shallow, such as along a shore or around a rock.

![Top view of toon water. Sand on the left, turquoise shallows darkening to deep blue, scattered white wave flecks, and solid white foam along the wavy shoreline and ringing a rock.](../assets/01-visuals-lighting-shaders/stylised-water.svg)

![Rendered blue sea surface with rolling waves, lighter sky colour towards the horizon and white sun glints on the crests.](../assets/01-visuals-lighting-shaders/examples/shader-water.jpg)

*Real example: waves, sky reflection and sun glints made entirely in a shader. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/shaders/your_first_shader/your_second_3d_shader.html), CC BY 3.0.*

**Agent Spec:** `depth = scene_depth − surface_depth` (linear units); `colour = mix(shallow, deep, clamp(depth/max_depth))` · foam: `noise > cutoff * clamp(depth/foam_dist)` [19] · distort noise UVs with a second scrolling texture [19] · one example: cutoff 0.777, foam distance 0.04-0.4 scene units [19]; rescale to your world · 2D: use a distance-to-shore mask · avoid: non-linear depth; visibly tiling noise.

## Fog and Atmospheric Depth
> Blend distant things towards a sky colour to show distance and hide the world's edge.

Air scatters light, so faraway hills look paler and bluer than near ones. Games copy this to make depth readable, set a mood and hide objects popping into view. In 2D, tinting background layers towards the sky colour gives the same effect.

![Four hill layers fading from dark green in front to pale blue far away. A graph below shows fog amount rising quickly with distance and then levelling off towards full.](../assets/01-visuals-lighting-shaders/fog-and-atmospheric-depth.svg)

![A stone hall rendered twice: depth fog fades the far end to grey, height fog gathers near the floor and leaves the upper arches clear.](../assets/01-visuals-lighting-shaders/examples/depth-and-height-fog.jpg)

*Real example: depth fog (left) and height fog (right). Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/environment_and_post_processing.html), CC BY 3.0.*

**Agent Spec:** `fog = 1 − exp(−distance·density)`; `colour = mix(colour, fog_colour, fog)` [20] · variants: density falling with height, warmer tint towards the sun [20]; linear start/end for direct art control · compute in linear, before tone mapping · match fog colour to the sky horizon · avoid: fogging gameplay-critical cues; fog on UI.

## Parallax Scrolling
> Background layers move at different speeds from the camera to suggest depth in 2D.

From a train window, fence posts rush past while mountains barely move. Splitting a 2D background into layers and scrolling the far ones more slowly gives that sense of depth. This differs from parallax mapping, a 3D shader trick that fakes depth inside one surface.

![The camera moves right and layers shift left by different amounts: sky (factor 0.1) hardly moves, hills (0.4) move a little, the play layer (1.0) moves fully, and foreground grass (1.4) moves most. Faded copies show the old positions.](../assets/01-visuals-lighting-shaders/parallax-scrolling.svg)

**Agent Spec:** `screen_x = world_x − camera_x·factor` · `factor`: 0 fixed, <1 behind, 1 play plane, >1 foreground [21]; e.g. sky 0.1, hills 0.5, forest 0.7 [21] · tile each layer at least viewport-wide and wrap [21] · round to whole pixels in pixel art · offer reduced scrolling for comfort · avoid: foreground layers covering hazards; collision on non-1.0 layers.

## Pixel-Perfect Rendering
> Draw at a low resolution and enlarge by whole numbers so every art pixel stays the same size.

Pixel art falls apart when scaled unevenly: some pixels come out wider than others and movement shimmers. Render the game to a small image, then scale it up 2, 3 or 4 times with no smoothing. Black bars or a slightly wider view absorb the leftover screen space.

![The same small face scaled two ways. At 2 times every art pixel is two screen pixels wide. At 2.375 times some are two wide and some three, so the columns look uneven.](../assets/01-visuals-lighting-shaders/pixel-perfect-rendering.svg)

![Close-up of a checker pattern and pixel-art face. Left: fractional scaling makes pixels uneven and the pattern blotchy. Right: whole-number scaling keeps every pixel the same size.](../assets/01-visuals-lighting-shaders/examples/pixel-scaling.jpg)

*Real example: fractional scaling (left) and whole-number scaling (right). Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html), CC BY 3.0.*

**Agent Spec:** typical base 256×224 to 640×480 [22]; 640×360 integer-scales to 720p, 1080p, 1440p, 4K [22] · nearest filtering · `scale = floor(min(screen_w/base_w, screen_h/base_h))` [22] · snap sprite draw positions to base pixels, keep simulation in floats; for smooth camera, render 1 px larger and offset by the remainder × scale · avoid: fractional zoom, rotated sprites, mixed pixel sizes.

## Palettes and Dithering
> Limit art to a fixed set of colours, and mix them in patterns to fake the shades between.

A small shared palette makes a game look consistent and lets you recolour it easily. With few colours, smooth gradients break into flat stripes called banding. Dithering scatters two neighbouring colours in a pattern that the eye blends from a distance. A Bayer matrix is the classic repeating pattern.

![A smooth purple-to-peach gradient; the same in four colours showing hard bands; and four colours with Bayer dithering, where checker-like patterns soften each step. The 4 by 4 matrix is shown with values 0 to 15.](../assets/01-visuals-lighting-shaders/palettes-and-dithering.svg)

**Agent Spec:** Bayer 4×4 rows `0 8 2 10 / 12 4 14 6 / 3 11 1 9 / 15 7 13 5`, ÷16 [23] · `t = (M[y%4][x%4] + 0.5)/16`; with position `v` on an N-colour ramp `index = clamp(floor(v·(N−1) + t), 0, N−1)` · use art-pixel coordinates, not screen pixels · palette swap via index texture plus lookup row · avoid: dithering behind small text; patterns that crawl when scrolling.

## 2D Lighting
> Dynamic lights and shadows on flat sprites, using normal maps and blocker shapes.

Sprites are flat pictures, but they can still react to a torch. A normal map tells each pixel which way it faces, so bricks brighten on the side towards the light. Separate outline shapes called occluders block light and cast shadows.

![A brick wall sprite lit from the left and from the right: the brick bevels facing the light brighten, so the highlights swap sides. A third panel shows a small square blocking a light and casting a dark wedge behind it.](../assets/01-visuals-lighting-shaders/2d-lighting.svg)

![The same 2D scene twice: unlit it is flat grey with white sprites; lit, orange, green and blue lights colour the sprites and black blocks cast long shadows.](../assets/01-visuals-lighting-shaders/examples/2d-lights.jpg)

*Real example: a 2D scene without lights (left) and with coloured lights and shadows (right). Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/2d/2d_lights_and_shadows.html), CC BY 3.0.*

**Agent Spec:** `lit = albedo*(ambient + Σ light_colour*max(N·L,0)*falloff)`; `L = normalize(lx−px, ly−py, height)`, height in px · occluders are polygons separate from art [24]; shadows by shadow map or visibility polygon; hard edges suit pixel art, filtering costs more [24] · cap overlapping lights per pixel: 4-8 · mirror the normal's x when flipping a sprite · avoid: baked directional shading fighting live lights.

## Anti-Aliasing
> Smoothing the jagged staircase edges and shimmer caused by sampling a picture one dot per pixel.

A pixel is either inside a shape or outside it if you test only its centre, which turns slanted lines into stairs. Anti-aliasing blends edge pixels according to how much is covered. Methods trade sharpness, cost and which kinds of flicker they fix.

![A slanted edge on a 10 by 10 pixel grid. With one sample per pixel it is a hard staircase. With sixteen samples per pixel the edge pixels take in-between greys that follow the line.](../assets/01-visuals-lighting-shaders/anti-aliasing.svg)

![A garden scene rendered twice: without anti-aliasing the box and leaf edges are jagged; with 8x multisampling they are smooth.](../assets/01-visuals-lighting-shaders/examples/msaa-comparison.jpg)

*Real example: no anti-aliasing (left) and 8× multisampling (right). Enlarge it to compare the edges. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/3d_antialiasing.html), CC BY 3.0.*

**Agent Spec:** MSAA: multisample geometry edges; misses shader and texture aliasing; often affordable on tiled GPUs [25] · FXAA: cheap full-screen blur of edges · SMAA: sharper [25] · TAA: accumulates jittered frames with motion vectors; can ghost [25] · textures need [mipmaps](14-performance-budgets.md#mipmaps) · pixel art: usually none · avoid: smoothing UI text with a post pass.

## References

1. [LearnOpenGL, *Light casters*](https://learnopengl.com/Lighting/Light-casters)
2. [Google, *Physically Based Rendering in Filament*](https://google.github.io/filament/Filament.md.html)
3. [LearnOpenGL, *PBR Theory*](https://learnopengl.com/PBR/Theory)
4. [Android Developers, *Textures*](https://developer.android.com/games/optimize/textures)
5. [LearnOpenGL, *Gamma Correction*](https://learnopengl.com/Advanced-Lighting/Gamma-Correction)
6. [Microsoft Learn, *Common Techniques to Improve Shadow Depth Maps*](https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps)
7. [LearnOpenGL, *SSAO*](https://learnopengl.com/Advanced-Lighting/SSAO)
8. [Godot docs, *Introduction to global illumination*](https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/introduction_to_global_illumination.html)
9. [LearnOpenGL, *HDR*](https://learnopengl.com/Advanced-Lighting/HDR)
10. [Godot docs, *Environment* (stable, read December 2026)](https://docs.godotengine.org/en/stable/classes/class_environment.html)
11. [MJP, *To Early-Z, or Not To Early-Z*](https://therealmjp.github.io/posts/to-earlyz-or-not-to-earlyz/)
12. [Imagination, *Do Not Use Discard* (PowerVR)](https://docs.imgtec.com/starter-guides/powervr-architecture/html/topics/rules/do-not-use-discard.html)
13. [Valve, *Stylization with a Purpose* (GDC 2008 slides)](https://cdn.fastly.steamstatic.com/apps/valve/2008/GDC2008_StylizationWithAPurpose_TF2.pdf)
14. [Iain Cantlay, *High-Speed, Off-Screen Particles* (GPU Gems 3)](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles)
15. [Roystan, *Toon Shader*](https://roystan.net/articles/toon-shader/)
16. [Blender NPR, *Inverse Hull Method*](https://bnpr.gitbook.io/bnpr/outline/inverse-hull-method)
17. [Roystan, *Outline Shader*](https://roystan.net/articles/outline-shader/)
18. [Xibanya, *Dissolve shader tutorial*](https://xibanya.github.io/ShaderTutorials/tutorial/Part12Dissolve.html)
19. [Roystan, *Toon Water*](https://roystan.net/articles/toon-water/)
20. [Inigo Quilez, *Better fog*](https://iquilezles.org/articles/fog/)
21. [Godot docs, *2D Parallax*](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html)
22. [Godot docs, *Multiple resolutions*](https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html)
23. [Wikipedia, *Ordered dithering*](https://en.wikipedia.org/wiki/Ordered_dithering)
24. [Godot docs, *2D lights and shadows*](https://docs.godotengine.org/en/stable/tutorials/2d/2d_lights_and_shadows.html)
25. [Unity URP docs 17, *Anti-aliasing*](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.0/manual/anti-aliasing.html)
