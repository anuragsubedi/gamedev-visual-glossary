# Animation & Motion

How characters and objects move on screen, and how that movement connects to gameplay. A frame is one still image; frame counts here assume 60 frames per second (fps) unless stated, so one frame is about 17 ms. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Animation Principles for Games
> Twelve classic rules for lively motion, adjusted so the player stays in control.

The twelve principles came from film animation: squash and stretch, staging, anticipation, pose-to-pose drawing, follow-through, slow in and out, arcs, secondary action, timing, exaggeration, solid drawing and appeal [1]. Games bend them. A long windup looks great but makes jumping feel late, so players' moves often shorten anticipation [1].

![Four panels: anticipation, a crouch before a jump; squash and stretch, a ball flattening on the ground; follow-through, a scarf still swinging after the body stops; arcs, a hand moving along a curve.](../assets/07-animation-motion/animation-principles-for-games.svg)

**Agent Spec:** priority for player actions: responsiveness → readable silhouette → weight → polish · anticipation `0-6 frames` (0-100 ms) on player moves, longer on enemies ([Anticipation and Telegraphing](02-game-feel-juice.md#anticipation-and-telegraphing)) · put weight into follow-through that input can interrupt [1] · secondary motion on separate [layers](#animation-layers) · exaggerate poses for small on-screen characters · 3D: check from every gameplay camera angle · see [Squash and Stretch](02-game-feel-juice.md#squash-and-stretch).

## Timing and Spacing
> Timing is how long a move takes; spacing is how far it travels between frames.

Together they create the sense of weight and speed. The same punch done in 2 frames (33 ms) feels sharper than in 5 frames (83 ms) [1]. Wide gaps between poses read as fast, and tightly packed poses read as slow. A heavy swing often starts packed, leaps through the strike, then settles.

![Two rows of dots showing one move at equal time steps. The light move has few, evenly spread dots. The heavy move has many dots bunched at the start and end with big gaps in the middle.](../assets/07-animation-motion/timing-and-spacing.svg)

**Agent Spec:** author durations in ms; convert with `frames = round(ms*fps/1000)` · light action `100-250 ms` total, heavy `400-900 ms` · hold key poses longer than in-betweens; snap through the contact pose (`1-2 frames`) · spacing = [easing](02-game-feel-juice.md#easing) per segment · advance by elapsed time, not by rendered frames · avoid: uniform spacing for organic motion, and resampling that drops the contact frame.

## Sprite Animation
> Showing a series of 2D drawings one after another to create movement.

A sprite is a 2D image in the game. Swap images quickly enough and it appears to walk. A walk is often built from four key poses per step: contact, down, passing and up. Each drawing can stay on screen for a different time, so a few good frames can feel better than many even ones.

![A strip of four walking poses labelled contact, down, passing and up. The body is lowest in the down pose and highest in the up pose.](../assets/07-animation-motion/sprite-animation.svg)

![Sprite sheet of a cartoon green frog in two rows of four: crouching, stretching up and leaping, then sitting with small head and eye changes.](../assets/07-animation-motion/examples/sprite-sheet.jpg)

*Real example: a sprite sheet: the jump frames on top, the idle frames below. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/2d/2d_sprite_animation.html), CC BY 3.0.*

**Agent Spec:** data: `frames[{rect, duration_ms, pivot, events}]`, `loop` · `acc += dt; while acc ≥ dur: acc -= dur; next frame` · walk/run `6-8 frames` at `8-12 fps`, idle `2-6 frames` at `4-8 fps` · fixed pivot at the feet · match playback to speed: `rate = speed / authored_speed` · mirror with horizontal flip if the art allows · see [Texture Atlases](14-performance-budgets.md#texture-atlases), [Pixel-Perfect Rendering](01-visuals-lighting-shaders.md#pixel-perfect-rendering).

## Startup, Active and Recovery
> The three phases of an attack: winding up, able to hit, and returning to ready.

Every attack can be measured in these frames. Startup is the delay before it can hit, active frames are when the hit area exists, and recovery is when you are stuck finishing. Some fighting-game light attacks start in 5 frames (83 ms) [2]. Slow startup and long recovery make big attacks risky.

![A frame bar at 60 fps: 5 startup frames (83 ms), then 3 active frames (50 ms) with the hit area shown, then 10 recovery frames (167 ms), 18 frames or 300 ms in total.](../assets/07-animation-motion/startup-active-and-recovery.svg)

**Agent Spec:** convention here: `startup` = frames **before** the first active frame, so the first hit is frame `startup+1`; many frame tables count that hit frame inside startup, so check sources · `total = startup + active + recovery` · at 60 fps: light `4-8 / 2-4 / 8-14` frames (67-133 / 33-67 / 133-233 ms), heavy `12-24 / 3-6 / 20-35` (200-400 / 50-100 / 333-583 ms) · drive from data and simulation steps, not the visual clip · enable [hitboxes](08-movement-physics-collision.md#hitboxes-and-hurtboxes) only while active.

## Frame Advantage
> Who can act first after an attack connects, and by how many frames.

After a hit or block, the defender is stunned for a moment while the attacker finishes recovering. If the attacker is free 4 frames (67 ms) sooner, the move is "+4"; if the defender is free first, the number is negative. This decides whether you may keep pressing or must defend.

![Two bars starting at the moment of contact. The attacker is busy for 12 more frames, the defender is stunned for 16. The 4 frame gap, 67 ms, is the attacker's advantage.](../assets/07-animation-motion/frame-advantage.svg)

**Agent Spec:** contact on first active frame: `advantage = stun - (active - 1 + recovery)` (frames; stun counted from the next frame) · later contact raises advantage · example: active 3, recovery 10, hitstun 16 → `+4`; blockstun 10 → `-2` · equal [hit stop](02-game-feel-juice.md#hit-stop) on both cancels out · a combo link works if next move's `startup + 1 ≤ advantage` · test with a frame-step debug view.

## Animation Cancelling
> Cutting an animation short by starting another action before it finishes.

Without cancels, every attack must play to the end, which can feel sluggish. Allowing a dodge or next attack to interrupt recovery makes combat fluid and creates combos. Deciding which moves cancel into which, and when, is a major design choice: too generous and attacks carry no risk.

![An attack's frame bar. During a marked window in recovery the player presses the next attack, the rest of recovery is skipped, and the new attack's startup begins.](../assets/07-animation-motion/animation-cancelling.svg)

**Agent Spec:** per move: `cancel_windows[{from_frame, to_frame, into: tags, condition: on_hit|on_block|always}]` · check [buffered input](02-game-feel-juice.md#input-buffering) each step inside the window · common order: normal → special → super · movement/dodge cancel late in recovery · on cancel: disable old hitboxes, clear hit list, stop old trails and sounds, then start the new move · avoid: cancelling into the same move without a limit.

## Animation State Machines
> A map of animation states, such as idle or jump, and the rules for switching between them.

A character is in one state at a time, playing that state's animation. Conditions like "speed above zero" or "left the ground" move it to another. Short crossfades, blending the old pose into the new, hide the seam. It is simple and predictable, but the number of arrows grows quickly as moves are added.

```mermaid
stateDiagram-v2
  Idle --> Run: speed > 0
  Run --> Idle: speed = 0
  Idle --> Jump: jump
  Run --> Jump: jump
  Jump --> Fall: moving down
  Fall --> Idle: landed
```

**Agent Spec:** transition: `{from, to, condition, blend_ms: 0-250, mode: immediate|sync_phase|at_end, priority}` [3] · hits and death from any state · `blend_ms: 0-50` for attacks, `100-200` for locomotion · alternative to crossfade: inertialization, switch at once and decay the pose offset [4] · gameplay state owns the truth; animation follows · see [Finite State Machines](09-game-ai.md#finite-state-machines).

## Blend Trees
> Mixing several animations by numbers such as speed and direction.

Instead of snapping from walk to run, a blend tree mixes the two according to how fast the character moves. A 2D version places clips on a map, for example by forward and sideways speed, and combines the closest ones [3]. The result is smooth movement from only a handful of animations.

![A triangle with idle, run forward and strafe right at its corners. A point inside it shows the mix: 20 percent idle, 50 percent run and 30 percent strafe.](../assets/07-animation-motion/blend-trees.svg)

**Agent Spec:** 1D: find neighbouring clips `a ≤ x ≤ b`, `w_b = (x-a)/(b-a)` · 2D: triangulate sample points [3], use barycentric weights (sum 1) · sync cyclic clips by normalised phase so footfalls line up · damp the input parameter (`half_life: 50-150 ms`) · place samples at each clip's authored speed · blend rotations as quaternions · avoid: blending clips with different foot order.

## Animation Layers
> Playing different animations on different body parts at the same time.

A character should be able to reload while running without needing a special "run and reload" clip. One layer drives the legs, another the upper body, chosen with a mask that lists which bones it affects [5]. Additive layers go further and add a small motion, such as breathing or flinching, on top.

![Three figures: a base layer with running legs, an upper body layer with a raised arm, and the combined result with both running legs and raised arm.](../assets/07-animation-motion/animation-layers.svg)

**Agent Spec:** evaluate base → upper layers in order · override: `pose = lerp(below, layer, w*mask)` · additive: `delta = clip - reference_pose`; `pos += w*delta_pos`, `rot = slerp(identity, delta_rot, w) * rot` · fade `w` over `100-200 ms` · feather masks over 1-2 spine bones · 2D: separate sprites or bone rigs for torso and legs · avoid: additive clips made against a different reference pose.

## Root Motion
> Letting the animation itself move the character, instead of code.

The root is the top bone that positions the whole skeleton. With root motion, a lunge travels exactly as the animator drew it, so feet do not slide [6]. Code-driven, in-place animation reacts faster to input and is easier to tune. Many games use both: code for running, root motion for attacks.

![Top: in place animation moved by code, with evenly spaced positions. Bottom: root motion, where positions are uneven because the lunge accelerates and stops with the drawn steps.](../assets/07-animation-motion/root-motion.svg)

**Agent Spec:** each step: `delta = root(t+dt) - root(t)`, rotate into character space, feed as desired velocity to the collision controller (never teleport) [3] · strip root translation from the visible pose · handle loop wrap · gravity stays in code unless the clip owns the air arc · to reach a target, warp the delta within a marked window [7] · networked games: replicate the clip time or the resulting position.

## Inverse Kinematics
> Working out joint angles so that a hand or foot ends up exactly where you want.

Normal animation rotates shoulder, then elbow, then wrist, and the hand lands wherever that leads. Inverse kinematics (IK) starts from the goal and solves backwards [8]. It plants feet on uneven ground, puts hands on door handles and lets heads look at things.

![A two-bone arm reaching three different targets. The shoulder stays fixed and the elbow bends by the amount needed for the hand to touch each target.](../assets/07-animation-motion/inverse-kinematics.svg)

**Agent Spec:** two bones `a, b`, target distance `d`: clamp `d` to `[|a-b|, a+b]`; inner elbow angle `= acos((a²+b²-d²)/(2ab))`; root `= atan2(target) ± acos((a²+d²-b²)/(2ad))` · 3D: pole vector picks the bend plane · long chains: CCD or FABRIK, `5-10` iterations · apply after animation, `weight 0-1`, smoothed `100-200 ms` · foot IK: raycast, lower pelvis first · limit joint angles.

## Springs
> Motion that chases a target like a weight on a spring, smooth even when the target moves.

A [tween](02-game-feel-juice.md#tweening) needs a fixed end and duration. A spring just keeps pulling toward wherever the target is now and remembers its velocity, so changes look natural. Damping is the braking: too little wobbles, too much crawls, and "critical" damping arrives quickly without oscillating [4].

![Three curves chasing a target. Under-damped overshoots and wobbles, critically damped arrives quickly without overshoot, over-damped creeps in slowly.](../assets/07-animation-motion/springs.svg)

**Agent Spec:** critical, frame-rate independent, half-life `h` s [4]: `y = 2*ln2/h; j0 = x - goal; j1 = v + j0*y; e = exp(-y*dt); x = e*(j0 + j1*dt) + goal; v = e*(v - j1*y*dt)` · `h: 0.05-0.3 s` · bouncy: `a = -w²(x-goal) - 2ζw·v`, `w = 2πf`, `f: 2-6 Hz`, `ζ: 0.3-0.7` · angles: wrap the error to ±180° · initial velocity can cause one crossing.

## Procedural Animation
> Movement calculated by code while the game runs, instead of drawn in advance.

Code can react to anything: a tail that trails behind, a body that leans into turns, legs that step where the ground actually is. It saves drawing endless variations and combines well with hand-made clips. The risk is motion that looks mechanical unless carefully tuned with delay and limits.

![A creature's head follows a wavy path and each body segment follows the one ahead at a fixed distance, making a natural-looking tail.](../assets/07-animation-motion/procedural-animation.svg)

**Agent Spec:** chain follow: `p[i] = p[i-1] + normalize(p[i] - p[i-1]) * length` · lean `= clamp(k*acceleration, ±10-15°)` via [spring](#springs) · bob `= A*sin(2π*distance/stride)`, driven by distance not time · look-at clamp `±60-80°` · foot stepping: move a foot when it drifts `> step_distance` from home, others planted · apply after clips, before [IK](#inverse-kinematics) · seed random variation.

## Motion Matching
> Picking the next pose by searching a large library of recorded movement.

Instead of hand-building states and transitions, the game asks many times per second: which recorded moment best continues my current pose and where I want to go? It then plays from there [9]. It can look very lifelike, but needs lots of motion capture, memory and careful tuning.

```mermaid
flowchart TD
  I[Input and wanted path] --> Q[Build query]
  C[Current pose and velocity] --> Q
  Q --> S["Search pose database"]
  S --> B{Much better match?}
  B -->|Yes| J[Jump there and blend]
  B -->|No| K[Keep playing]
```

**Agent Spec:** features per frame: foot and hip position/velocity, future trajectory at about `0.2, 0.4, 0.6 s` · normalise each feature; `cost = Σ w_i (q_i - db_i)²` · search every `100-200 ms` or on input change · favour continuing the current clip to stop jitter · blend with inertialization [4] · acceleration structure for large sets · prefer a [state machine](#animation-state-machines) for small move sets or 2D.

## References

1. [Game Developer, *The 12 principles of animation in video games*](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games)
2. [Infil, *Killer Instinct guide: The Basics*](https://ki.infil.net/basics2.html)
3. [Godot docs, *Using AnimationTree*](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html)
4. [Daniel Holden, *Spring-It-On*](https://theorangeduck.com/page/spring-roll-call)
5. [Unity manual, *Animation layers*](https://docs.unity.com/en-us/engine/current/manual/animation-section/animation-mecanim/animation-animator-controller/animation-state-machines/animation-layers)
6. [Unreal Engine docs, *Root Motion*](https://dev.epicgames.com/documentation/en-us/unreal-engine/root-motion-in-unreal-engine)
7. [Unreal Engine docs, *Motion Warping*](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine)
8. [Unity manual, *Inverse kinematics*](https://docs.unity.com/en-us/engine/current/manual/animation-section/animation-mecanim/avatar-creationand-setup/inverse-kinematics)
9. [Unreal Engine docs, *Motion Matching*](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine)
