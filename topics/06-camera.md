# Camera

The camera decides what the player can see, and a poor one can make a good game tiring or unfair. These entries cover following, framing and projection. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Deadzone
> A box in the middle of the screen where the player can move without moving the camera.

Also called a camera window. If the view follows every tiny step, the whole world jitters. Inside the box the camera stays still; when the player pushes against an edge, the camera moves just enough to keep them inside [1]. This is separate from a controller stick deadzone, which ignores tiny stick tilts.

![Left: the player moves inside a dashed box and the camera stays still. Right: the player pushes past the box edge and the camera frame shifts to follow.](../assets/06-camera/deadzone.svg)

**Agent Spec:** `half_w: 5-20%` of view width, `half_h: 10-25%` of view height · per axis: `d = target - cam; if d > half: cam += d - half; elif d < -half: cam += d + half` · then optionally [smooth](#camera-smoothing) toward that goal · one common engine uses margins of 0.2, off by default [2] · 3D: apply in screen space or as a cylinder around the target · avoid: large vertical zones that hide landings.

## Camera Smoothing
> Easing the camera toward its goal so it glides instead of snapping.

The usual trick moves the camera a fraction of the remaining distance each step. A fixed fraction per frame is a common mistake: at 144 frames per second it runs far more often than at 30, so the camera behaves differently. An exponential formula using elapsed time gives the same motion at any frame rate [3].

![Two graphs of camera position over one second. Moving 10 percent per frame, the 144 fps curve arrives much sooner than the 30 fps curve. With the time-based formula both frame rates fall on the same curve.](../assets/06-camera/camera-smoothing.svg)

**Agent Spec:** `cam = lerp(cam, goal, 1 - exp(-λ*dt))` [3], or `1 - 2^(-dt/half_life)` [4] · `half_life: 50-200 ms`; 10% per frame at 60 fps ≈ λ 6.3 /s ≈ 110 ms; 1% ≈ 1.15 s; 50% ≈ 17 ms · vertical may differ from horizontal, and up from down [5] · avoid: `lerp(cam, goal, 0.1)` or `speed*dt` as the factor · reset on teleport · see [Springs](07-animation-motion.md#springs).

## Look-Ahead
> Shifting the view toward where the player is heading, to show what is coming.

A centred character wastes half the screen on where you have already been. Look-ahead pushes the view forward, giving more time to react. It can follow facing direction, velocity or aim [1]. Change sides gently, or every turn swings the whole screen.

![A character facing right sits left of centre, so most of the screen shows the path ahead, including an enemy that a centred camera would not reveal.](../assets/06-camera/look-ahead.svg)

**Agent Spec:** facing: `goal.x = player.x + face*offset`, `offset: 10-25%` of view width · velocity: projected [1]: `goal = pos + vel*t`, `t: 0.2-0.5 s`, clamped · aim: blend toward cursor or right stick, `20-40%` · smooth the offset separately with a longer half-life (`200-400 ms`) · add hysteresis or a short delay before flipping · avoid: driving it from noisy frame-to-frame velocity.

## Platform Snapping
> Keep the camera level during jumps and move it vertically only after landing.

If the camera follows every hop, the ground bounces up and down and jumps are harder to judge. With platform snapping the view holds its height while the player is airborne, then glides to the new floor when they land [1]. Long falls need an exception so the ground stays visible.

![A character jumps up onto a higher ledge. The camera height stays flat during the jump, then rises smoothly after landing.](../assets/06-camera/platform-snapping.svg)

**Agent Spec:** `if grounded: anchor_y = player.y` · each step smooth `cam.y → anchor_y`, `half_life: 100-200 ms` · override while airborne when the player leaves a vertical band (e.g. below `25%` from the bottom): follow immediately and add downward look-ahead · apply horizontally as usual · wall-slides and ladders count as grounded · 3D: smooth the look-at height the same way.

## Camera Bounds
> Limits that stop the camera from showing past the edge of a level or room.

Seeing empty space beyond the level breaks the illusion and wastes screen. The camera follows the player until an edge of the view reaches the boundary, then stops while the player walks on [1]. Rooms can each have their own limits, with a short slide between them.

![A level wider than the screen. In the middle the camera centres on the player; near the right edge the camera frame stops and the player moves off centre.](../assets/06-camera/camera-bounds.svg)

**Agent Spec:** after smoothing: `cam.x = clamp(cam.x, left + view_w/2, right - view_w/2)`; same for y · if the room is smaller than the view, centre on the room · recompute after zoom or aspect changes · room change: interpolate limits or blend over `300-600 ms` · [screen shake](02-game-feel-juice.md#screen-shake) is added after clamping, so leave a few px of margin art · engine support often includes smoothed limits [2].

## Multi-Target Framing
> Moving and zooming so that several players or important objects all stay visible.

With two players, or a player and a boss, centring on one can lose the other. A common answer is to aim at the middle of a box drawn around everyone, then zoom out until the box fits [1][5]. Set a zoom limit, or characters shrink to specks.

![Two characters close together are framed tightly. When they move apart, the camera frame grows around both, keeping a margin, and stays centred between them.](../assets/06-camera/multi-target-framing.svg)

**Agent Spec:** `box = bounds(targets)`; `center = box.center`; `zoom = min(view_w/(box.w + 2m), view_h/(box.h + 2m))`, clamped to `[min_zoom, max_zoom]`, `m: 10-15%` of view · weighted centre: `Σ(p*w)/Σw`, fading `w` with distance [5] · 3D: camera distance `= radius / sin(min_fov/2)` · beyond min zoom: tether, teleport or [split](#split-screen) · smooth zoom and position together.

## Split Screen
> Dividing the display so each local player gets their own view.

Split screen lets players wander apart without restricting anyone, but each view gets much less room [5]. A dynamic version shares one screen while players are close, then splits along a line that faces from one to the other. Blending the change gradually avoids a disorienting jump [5].

![Left: nearby players share one screen. Right: distant players get two views divided by a slanted line that sits between them.](../assets/06-camera/split-screen.svg)

**Agent Spec:** fixed: 2 players halves, 3-4 quadrants; adjust [FOV](#field-of-view) per viewport aspect · dynamic: split line is perpendicular to the player-to-player direction; merge inside `inner` distance, separate beyond `outer`, cross-fade between [5] · each view renders the scene again, so budget for it ([Frame Budget](14-performance-budgets.md#frame-budget)) · HUD and safe areas per viewport · pair with: [Multi-Target Framing](#multi-target-framing).

## Projection Types
> How a 3D world is flattened onto the screen: with shrinking distance or without.

In perspective projection, far things look smaller, as they do to your eyes. In orthographic projection, size stays the same at any distance, which keeps grids and sizes easy to read. The choice is separate from the viewpoint: side-on, top-down, first-person and third-person describe where the camera sits.

![The same row of three equal posts. In perspective they get smaller with distance; in orthographic they all appear the same height.](../assets/06-camera/projection-types.svg)

**Agent Spec:** perspective: `screen = focal * (x, y)/z`, `focal = (view_h/2)/tan(vfov/2)` · orthographic: `screen = (x, y) * pixels_per_unit`, depth only orders drawing · ortho suits pixel art, strategy and UI; perspective suits depth and speed · fake 2D depth with [Parallax Scrolling](01-visuals-lighting-shaders.md#parallax-scrolling) · near plane as far out as possible to reduce depth fighting.

## Isometric and Dimetric Views
> A slanted, no-perspective view that shows the top and two sides of objects.

Strategy and role-playing games use it to show depth while keeping every tile the same size. True isometric draws ground lines at 30 degrees. Most "isometric" pixel art uses a 2:1 slope of about 26.6 degrees, which is technically dimetric, because it makes clean pixel steps [8].

![Two tile diamonds. True isometric has edges at 30 degrees. The 2 to 1 version is slightly flatter at 26.6 degrees, two pixels across for every one down.](../assets/06-camera/isometric-and-dimetric-views.svg)

**Agent Spec:** 2:1 tile `W × H = W × W/2` · tile→screen: `sx = (tx - ty)*W/2`, `sy = (tx + ty)*H/2` · screen→tile: `tx = (sx/(W/2) + sy/(H/2))/2`, `ty = (sy/(H/2) - sx/(W/2))/2`, then floor · draw back to front by `tx + ty`, then height · orthographic 3D: yaw 45°, pitch 30° for 2:1, 35.26° for true isometric · rotate input by 45° · see [Tilemaps and Autotiling](11-level-world-design.md#tilemaps-and-autotiling).

## Field of View
> How wide an angle the camera sees, measured in degrees.

Usually shortened to FOV. A narrow angle acts like a zoom lens; a wide one shows more but stretches the edges. The number can mean horizontal or vertical, so always say which. Console games often use about 60 degrees and PC games 90 to 100 [6]. Let players adjust it [7].

![A top-down view of two camera cones. The narrow 60 degree cone misses a figure off to the side that the wider 90 degree cone includes.](../assets/06-camera/field-of-view.svg)

**Agent Spec:** `tan(hfov/2) = aspect * tan(vfov/2)`; 90° horizontal at 16:9 ≈ 59° vertical · store vertical and keep it fixed so wider screens see more (Hor+) [6] · first person slider `70-110°` horizontal; third person vertical `45-70°` · speed effect `+5-15°`, eased over `200-500 ms`, with an off switch · separate weapon-model FOV if needed · see [Motion Comfort](13-accessibility-comfort.md#motion-comfort).

## Spring Arm and Occlusion
> Pull a third-person camera closer when a wall gets between it and the player.

The camera sits at the end of an invisible arm behind the character. Occlusion means something blocks the view. The game casts a ray or sphere from the character toward the camera, and if it hits, the camera moves in front of the obstacle [9]. Without this, walls fill the screen.

![Top-down view. With open space the camera sits at full arm length behind the player. With a wall in the way it is pulled in to just before the wall.](../assets/06-camera/spring-arm-and-occlusion.svg)

![Diagram of a character on the left and a camera on the right: a ray from the character hits a brick wall, so the camera moves forward to the hit point.](../assets/06-camera/examples/spring-arm-collision.jpg)

*Real example: the arm shortens to the point where it meets the wall. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/3d/spring_arm.html), CC BY 3.0.*

**Agent Spec:** `pivot` at head height; `hit = spherecast(pivot, -view_dir, arm_len, radius 0.2-0.3 m)`; `goal = hit ? hit.distance - margin : arm_len` · pull in instantly, ease out with `half_life 150-300 ms` · exclude the player and small props · thin objects: fade them instead · very close: fade the character · engine defaults can be tiny (length 1, margin 0.01) [9] · pair with: [Raycasts and Shapecasts](08-movement-physics-collision.md#raycasts-and-shapecasts).

## Camera Update Order
> Move the camera after everything it watches has finished moving.

If the camera updates before the player, it chases where the player was last frame and the image can stutter. The same happens when physics runs in fixed steps but the camera reads raw positions. Run the camera late in the frame, using the smoothed positions that will actually be drawn.

```mermaid
flowchart TD
  I[Read input] --> P[Physics steps]
  P --> B["Blend previous and current"]
  B --> F[Camera follow and smooth]
  F --> C[Clamp to bounds]
  C --> S[Add shake]
  S --> R[Render]
```

**Agent Spec:** `draw_pos = lerp(prev, cur, accumulator/step)` [10]; follow `draw_pos`, not `cur` · keep `base_camera` state apart from `final = base + shake` so shake never feeds back [5] · pixel art: snap the final camera position to whole pixels, after smoothing · look input applies this frame, unsmoothed or nearly so · see [Fixed Timestep](08-movement-physics-collision.md#fixed-timestep), [Pixel-Perfect Rendering](01-visuals-lighting-shaders.md#pixel-perfect-rendering).

## Cuts and Blends
> Switching views either instantly or by gliding from one camera to the next.

A cut jumps straight to a new shot; it is clear and quick. A blend moves and turns the camera smoothly between two setups, which keeps the player oriented when the shots are close. Gliding between distant or opposite views can be confusing or slow, so cut there.

```mermaid
flowchart TD
  A[New camera requested] --> B{Same space and similar angle?}
  B -->|Yes| C[Blend with ease in-out]
  B -->|No| D{Jarring if sudden?}
  D -->|No| E[Hard cut]
  D -->|Yes| F[Quick fade, then cut]
```

**Agent Spec:** virtual cameras with `priority`; highest wins · blend `300-1500 ms`, ease in-out: lerp position, slerp rotation, interpolate FOV · from the live pose, so interrupted blends do not pop · keep subjects on the same screen side across cuts (180° rule) · keep movement input relative to the old view until the stick is released · reset smoothing after a cut · skippable cinematics · see [Easing](02-game-feel-juice.md#easing).

## References

1. [Itay Keren, *Scroll Back: The Theory and Practice of Cameras in Side-Scrollers*](https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers)
2. [Godot docs, *Camera2D*](https://docs.godotengine.org/en/stable/classes/class_camera2d.html)
3. [Rory Driscoll, *Frame Rate Independent Damping Using Lerp*](https://www.rorydriscoll.com/2016/03/07/frame-rate-independent-damping-using-lerp/)
4. [Daniel Holden, *Spring-It-On*](https://theorangeduck.com/page/spring-roll-call)
5. [Squirrel Eiserloh, *Juicing Your Cameras with Math* (GDC 2016 slides)](http://www.mathforgameprogrammers.com/gdc2016/GDC2016_Eiserloh_Squirrel_JuicingYourCameras.pdf)
6. [Wikipedia, *Field of view in video games*](https://en.wikipedia.org/wiki/Field_of_view_in_video_games)
7. [Xbox Accessibility Guideline 117, *Visual distractions and motion*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-117-visual-distractions-motion)
8. [Wikipedia, *Isometric video game graphics*](https://en.wikipedia.org/wiki/Isometric_video_game_graphics)
9. [Godot docs, *SpringArm3D*](https://docs.godotengine.org/en/stable/classes/class_springarm3d.html)
10. [Glenn Fiedler, *Fix Your Timestep!*](https://gafferongames.com/post/fix_your_timestep/)
