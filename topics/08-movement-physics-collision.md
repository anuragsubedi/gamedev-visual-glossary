# Movement, Physics & Collision

How things move, fall, touch and bounce, and the small cheats that make controls feel fair. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Jump Arc from Height and Time
> Choose how high and how long a jump is, then calculate gravity and launch speed.

Guessing at gravity and jump force until a jump feels right is slow. Flip the problem round: decide the jump height and the time to reach the top, and let two short formulas give you the physics. Now "jump three tiles high in 0.4 seconds" is a setting you can type in.

![A jump arc. Height h is measured from the ground to the top; t is the time from take-off to the top. Gravity is 2h divided by t squared and launch speed is 2h divided by t.](../assets/08-movement-physics-collision/jump-arc.svg)

**Agent Spec:** inputs `jump_height h`, `time_to_apex t: 0.3-0.5 s` · `gravity = 2h/t²`, `v0 = 2h/t` [1] · to hit a horizontal distance `x` to apex at run speed `vx`: `t = x/vx` · expose h and t to designers, derive the rest · avoid: hand-tuning gravity and force separately; expecting an exact apex with large steps (error is about `v0·dt/2`).

## Asymmetric Gravity
> Fall faster than you rise, with a cap on fall speed, for a jump that feels crisp instead of floaty.

A physically correct jump spends as long coming down as going up, and many players read that as floaty. Most platformers use stronger gravity on the way down. A maximum fall speed then keeps long drops readable and controllable.

![Two arcs with the same height. The dashed one is symmetric; the solid one falls at 2.5 times gravity and lands much sooner.](../assets/08-movement-physics-collision/asymmetric-gravity.svg)

**Agent Spec:** `fall_gravity_mult: 1.5-3` once `vy` points down · switch gravity at the apex and keep velocity continuous [1] · `max_fall_speed` clamp; Celeste uses 160 px/s, or 240 when holding down, at 320×180 [2][3] · pair with: [Variable Jump Height](#variable-jump-height), [Apex Hang](#apex-hang).

## Variable Jump Height
> Tap for a hop, hold for a full jump.

Players expect a longer press to mean a bigger jump. The game launches at full speed every time, then cuts the rise short if the button is released early. One button gains a whole range of expression.

![Left: a tap releases early and gives a low arc. Right: holding the button to the apex gives a tall arc.](../assets/08-movement-physics-collision/variable-jump-height.svg)

**Agent Spec:** cut method: on release while rising, `vy *= 0.4-0.5` once · hold method: keep launch speed while held, up to `hold_ms: 200` (Celeste) [2] · alternative: raise gravity 2-3× while rising with the button up · avoid: applying the cut to springs, knockback or other non-jump launches.

## Coyote Time
> A short grace period in which you can still jump after walking off a ledge.

Named after the cartoon coyote who hangs in the air before falling. Players often press jump a moment after their character has left the platform, and feel cheated when nothing happens. Keeping the jump available for a few frames makes the controls feel fair, and most players never notice the help.

![A character runs off a ledge. Within roughly 100 milliseconds a jump still works; after that it is too late.](../assets/08-movement-physics-collision/coyote-time.svg)

**Agent Spec:** `coyote_ms: 80-120` (Celeste 100) [2] · refill timer while grounded, count down in air, jump allowed if `timer > 0` · set timer to 0 when a jump starts, or players can double jump · forgives a **late** press; [Jump Buffering](#jump-buffering) forgives an **early** one, so ship both.

## Jump Buffering
> Remember a jump press made just before landing and use it on touchdown.

Players often press jump a fraction before their feet touch the ground. Without a buffer that press is lost and the game feels unresponsive. With one, the press waits briefly and fires on the first legal frame.

![A falling character presses jump just before landing. The press is stored for a short window, and the jump fires at the moment of landing.](../assets/08-movement-physics-collision/jump-buffering.svg)

**Agent Spec:** `jump_buffer_ms: 100-150` · on press set timer; each step, if `timer > 0` and jump is legal, jump and clear it · count in seconds, not frames · the same pattern serves attacks and dodges ([Input Buffering](02-game-feel-juice.md#input-buffering)) · avoid: buffers above ~200 ms, which fire jumps the player no longer wants.

## Apex Hang
> Lower gravity near the top of a jump to give a moment of extra control.

Most aiming happens at the top of a jump. Weakening gravity there, only while the button is held, stretches that moment. The player gets time to line up the landing without the whole jump becoming floaty.

![Two arcs. The normal one is dashed; the solid one stays flatter and longer around the top, where gravity is halved.](../assets/08-movement-physics-collision/apex-hang.svg)

**Agent Spec:** if jump held and `|vy| < threshold`: `gravity *= 0.5`; Celeste threshold is 40 px/s against a 105 px/s launch [2][3] · scale the threshold to ~30-40% of your launch speed · optional: small air-speed bonus in the same window.

## Acceleration and Air Control
> How quickly a character reaches top speed, stops, and steers in mid-air.

Two characters with the same top speed can feel completely different. Reaching it almost instantly feels tight and precise; building up slowly feels heavy or slippery. Stopping deserves its own setting, because overshooting a ledge annoys players more than a slow start does.

![Speed over time. The snappy curve rises and falls almost vertically; the heavy curve ramps up and down gradually.](../assets/08-movement-physics-collision/acceleration-curves.svg)

**Agent Spec:** `v = move_toward(v, input*max_speed, accel*dt)` · `time_to_max: 50-120 ms` tight, `250-600 ms` heavy · `decel ≥ accel`; add extra turn acceleration when input opposes velocity · `air_accel_mult: 0.5-0.9`; Celeste 0.65, run 90 px/s, accel 1000 px/s² [2] · 3D: apply to the horizontal plane, camera-relative.

## Dash
> A short burst at fixed speed that ignores normal movement rules.

A dash trades control for speed: once it starts, direction and distance are fixed. That commitment is what makes it readable and satisfying. A cooldown or a limited number of charges stops it replacing walking.

![A dash in phases: a brief wind-up, a fixed-velocity active burst without gravity, then a cooldown.](../assets/08-movement-physics-collision/dash.svg)

**Agent Spec:** `dash_ms: 120-200`, `speed: 2.5-4× run`, `cooldown_ms: 200-800` · Celeste: 240 px/s for 150 ms, cooldown 200 ms, exits at 160 px/s [2] · lock direction at start, gravity off, keep some exit speed · recharge on ground · pair with: trail, [Invincibility Frames](#invincibility-frames), 30-50 ms [Hit Stop](02-game-feel-juice.md#hit-stop) · sweep the motion so it cannot pass through walls.

## Corner Correction
> Nudge the character around a corner they barely clipped.

Missing a gap by two pixels and bumping your head feels like the game's fault. If the overlap is tiny, slide the character sideways and let the jump continue. Used gently, it goes unseen.

![Without correction the character's head hits the block corner and the jump ends. With it, the character is nudged sideways and keeps rising.](../assets/08-movement-physics-collision/corner-correction.svg)

**Agent Spec:** on ceiling hit while rising, test offsets `±1..N px`; move to the first free one and keep `vy` · `N ≈ 25-40%` of body width at most; Celeste uses up to 4 px, and does the same for dashes into ledges [2] · skip if the player is steering into the block.

## Slopes and Sliding
> Keep the part of a movement that runs along a surface, and hold feet to the ground on slopes.

If a character stops dead on touching a wall at an angle, movement feels sticky. Removing only the part of the velocity that pushes into the wall lets them slide along it. On slopes the opposite problem appears: walking downhill launches the character off the ground, so games snap them back down.

![Left: diagonal motion into a wall keeps only its component along the wall. Right: a character slightly above a slope is snapped down onto it.](../assets/08-movement-physics-collision/slopes-and-sliding.svg)

**Agent Spec:** slide: `v -= dot(v, n) * n` when `dot(v, n) < 0`; repeat for the remaining motion, `max_iterations: 4` · walkable if `dot(n, up) ≥ cos(max_slope)`, `max_slope: 45°` · snap down by a small distance when grounded last step and not jumping · defaults match a common engine character controller [4] · avoid: sliding down gentle slopes while standing still.

## One-Way Platforms
> Platforms you can jump up through but still land on.

Also called semi-solid or jump-through platforms. They let a level stack floors without forcing the player around the sides. The trick is to collide only when the character is falling and was above the surface a moment ago.

![Left: a rising character passes through the platform from below. Right: a falling character whose feet were above the top lands on it.](../assets/08-movement-physics-collision/one-way-platform.svg)

**Agent Spec:** solid only if `vy` is downward **and** `previous_feet ≥ platform_top - margin` (up-positive), `margin: 1-2 px` or `1-3 cm` · drop through: down + jump ignores that platform for `150-250 ms` · moving platforms: use positions relative to the platform.

## Overlap Tests
> Cheap maths for deciding whether two simple shapes touch.

Checking detailed outlines is expensive, so games wrap objects in boxes and circles. Two upright boxes overlap when their ranges overlap on every axis. Two circles overlap when their centres are closer than their radii added together. Rotated or many-sided convex shapes use the separating axis theorem (SAT): if any direction shows a gap, they do not touch.

![Left: two boxes whose ranges overlap on both axes. Right: two circles whose centre distance d is less than the sum of their radii.](../assets/08-movement-physics-collision/overlap-tests.svg)

**Agent Spec:** AABB: `a.min ≤ b.max && a.max ≥ b.min` on every axis · circle/sphere: `dist² < (r1+r2)²`, no square root · circle-box: clamp centre to box, then distance test [5] · SAT: convex shapes only; test edge normals (plus cross products of edges in 3D); smallest overlap = push-out vector [6] · many objects: broad phase first ([Spatial Partitioning](14-performance-budgets.md#spatial-partitioning)).

## Raycasts and Shapecasts
> Ask the world "what would I hit along this line?" with a thin ray or a moving shape.

A raycast is an invisible laser that reports the first thing it hits. It handles bullets, line of sight and "is there ground below me?". A ray has no thickness, though, so it can slip through gaps a body cannot. A shapecast sweeps a whole circle, box or capsule instead.

![A thin ray passes through a gap between two walls, while a circle swept along a nearby path hits the lower wall.](../assets/08-movement-physics-collision/raycast-shapecast.svg)

**Agent Spec:** inputs `origin, direction, max_distance, mask`; outputs `point, normal, distance, object` · ground check: shapecast the body's shape down `2-5 cm` or `1-2 px`, not one centre ray · always exclude the caster and pass a [layer mask](#collision-layers-and-masks) · start slightly inside the body so a touching surface is not missed.

## Collision Layers and Masks
> Labels that decide which kinds of object can touch each other.

Your own bullets should not hit you, and coins should not block enemies. Each object gets a layer ("what I am") and a mask ("what I look for"). That sorts out most special cases without code, and saves the physics engine work.

![A matrix of Player, Enemy, Bullet and Wall. Ticks mark pairs that collide, such as Bullet with Enemy; Bullet and Player do not.](../assets/08-movement-physics-collision/layers-masks.svg)

**Agent Spec:** bitfields: `hit = (a.mask & b.layer) != 0` · engines differ on whether one side or both must match, so check yours [7][8] · start with: world, player, enemy, player_attack, enemy_attack, pickup, trigger · name the bits once in one file · avoid: filtering by name or tag inside collision callbacks.

## Body Types
> Static, dynamic, kinematic: who is in charge of moving this object?

Level geometry never moves. Crates and debris should be pushed around by the simulation. Player characters usually sit in between: your code decides where they go, and the engine only reports what they touch. Using full simulation for a player is a common cause of slippery, unpredictable controls.

```mermaid
flowchart TD
  A{Does it move?} -->|No| S[Static: walls, floors]
  A -->|Yes| B{Who decides how?}
  B -->|Physics| D[Dynamic: crates, debris]
  B -->|Your code| K[Kinematic: players, lifts]
  A -->|Only detects| T[Trigger: pickups, zones]
```

**Agent Spec:** player/NPC → kinematic or character body; you apply gravity and friction yourself [7] · dynamic → change with forces (continuous) or impulses (instant), never by setting position each frame · trigger/sensor → overlap events only, no push-back; fast objects can skip one, so sweep if it matters [8] · "kinematic" means slightly different things per engine.

## Hitboxes and Hurtboxes
> One invisible shape deals damage, another receives it.

The drawn character is a poor guide for fair combat. Instead, attacks carry a hitbox that exists only during the dangerous frames, and characters carry a hurtbox that can be struck. Sizing them separately lets you be generous: big hitboxes on the player's sword, small hurtboxes on the player's body.

![An attacker's red hitbox around the sword overlaps the defender's green hurtbox around the body, so the hit counts.](../assets/08-movement-physics-collision/hitbox-hurtbox.svg)

**Agent Spec:** separate from movement collider · enable hitbox only on [active frames](07-animation-motion.md#startup-active-and-recovery) · one hit per target per swing (keep a hit list) · player hurtbox `70-90%` of the sprite, player hitboxes `110-130%`; bullet-hell hurtbox a few px · payload: damage, knockback, hit stop, team · avoid: using the body collider for damage.

## Invincibility Frames
> A brief window in which a character cannot be hurt.

Often shortened to i-frames. Without them, standing in an enemy could drain a full health bar in a fraction of a second. They also power dodge rolls: the roll is safe because the character is briefly untouchable. Always show it, or it looks like a bug.

![A timeline. The first hit counts and starts an invincible window; a second hit inside that window is ignored; then normal play resumes.](../assets/08-movement-physics-collision/invincibility-frames.svg)

**Agent Spec:** after damage `500-1500 ms`; dodge `200-400 ms`, starting `0-50 ms` after input · disable the hurtbox, not the body collider · signal with a gentle opacity pulse or outline, not a fast flash: stay under 3 flashes/s ([Photosensitivity](13-accessibility-comfort.md#photosensitivity)) · on expiry, re-check overlaps so hazards still hurt.

## Fixed Timestep
> Run physics in equal slices of time, however fast the screen draws.

If physics uses each frame's length, a fast PC and a slow phone simulate different games, and one long frame can throw an object through a wall. Instead, save up elapsed time and spend it in equal steps. Drawing then blends the last two physics states so motion stays smooth.

![Uneven render frames above; equal physics steps below. Leftover time sets how far to blend between the previous and current physics states.](../assets/08-movement-physics-collision/fixed-timestep.svg)

**Agent Spec:** `step: 1/60 s` · `acc += min(frame_time, 0.25)`; `while (acc >= step) { prev = cur; simulate(step); acc -= step }`; `alpha = acc/step`; `draw = lerp(prev, cur, alpha)` [9] · the clamp prevents a spiral where catching up takes longer than real time · read input per frame, consume it per step · blending adds up to one step of latency.

## Integration Methods
> The recipe for turning acceleration into velocity and velocity into position each step.

Games move time forward in small jumps, and the order of two lines matters. Updating position before velocity (explicit Euler) adds energy, so springs grow until they explode. Swapping the lines (semi-implicit Euler) costs nothing and stays stable for typical springs, which is why it is the usual default.

![A simulated spring. Explicit Euler oscillates wider and wider; semi-implicit Euler keeps a steady size.](../assets/08-movement-physics-collision/integration-methods.svg)

**Agent Spec:** default: `v += a*dt; x += v*dt` in that order [10] · Verlet: good for ropes and cloth with constraints · RK4: more accurate for smooth forces, rarely needed in games · stiff springs still need small steps or a [damped spring formula](07-animation-motion.md#springs) · scale by `dt` once per integration; never scale one-off impulses.

## Tunnelling
> Fast objects can skip straight through thin walls between two physics steps.

Physics checks positions at intervals, like photographs. A bullet can be in front of a wall in one photo and behind it in the next, without ever touching it. Swept tests, also called continuous collision detection (CCD), check the whole path between photos.

![Top: a bullet tested only at each step passes the wall undetected. Bottom: sweeping along the path finds the wall.](../assets/08-movement-physics-collision/tunnelling.svg)

**Agent Spec:** risk when `speed*dt > wall_thickness + object_size` · fixes: enable CCD on fast small bodies; ray- or shapecast from old to new position; thicker colliders; more substeps [8][11] · hitscan weapons: raycast, no projectile body · avoid: assuming CCD covers everything; it may ignore pairs of moving bodies or triggers [8].

## References

1. [Kyle Pittman, *Building a Better Jump* (GDC 2016 slides)](https://media.gdcvault.com/gdc2016/Presentations/Pittman_Kyle_BuildingBetterJump.pdf)
2. [Celeste `Player.cs` source](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs)
3. [Maddy Thorson, *Celeste & Forgiveness*](https://maddymakesgames.com/articles/celeste_and_forgiveness/)
4. [Godot docs, CharacterBody2D](https://docs.godotengine.org/en/stable/classes/class_characterbody2d.html)
5. [MDN, *3D collision detection*](https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection)
6. [dyn4j, *SAT (Separating Axis Theorem)*](https://dyn4j.org/2010/01/sat/)
7. [Godot docs, *Physics introduction*](https://docs.godotengine.org/en/stable/tutorials/physics/physics_introduction.html)
8. [Box2D docs, *Simulation*](https://box2d.org/documentation/md_simulation.html)
9. [Glenn Fiedler, *Fix Your Timestep!*](https://gafferongames.com/post/fix_your_timestep/)
10. [Glenn Fiedler, *Integration Basics*](https://gafferongames.com/post/integration_basics/)
11. [Godot docs, *Troubleshooting physics issues*](https://docs.godotengine.org/en/stable/tutorials/physics/troubleshooting_physics_issues.html)
