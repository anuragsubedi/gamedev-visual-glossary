# Game Feel & Juice

Game feel is how it feels to control a game; one well-known definition is real-time control of objects in a simulated space, with interactions emphasised by polish [1]. These entries cover that polish. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Juice
> Extra feedback that makes one action look, sound and feel important.

Juice is everything a game adds on top of the rules to amplify an event: sound, particles, shake, flashes, bouncing [1]. A block that vanishes works; a block that cracks, pops and scatters pieces feels good. Add it after the controls work, because juice cannot repair movement that is badly tuned.

```mermaid
flowchart LR
  H[Hit lands] --> S[Sound]
  H --> T[Hit stop]
  H --> F[Flash]
  H --> K[Knockback]
  H --> P[Particles]
  H --> C[Screen shake]
```

**Agent Spec:** gameplay emits one event `(type, position, direction, strength 0-1)`; presentation subscribes and fires all layers on the same frame · scale every layer by `strength` · juice never changes game rules or random-number order · pair with: [Feedback Hierarchy](#feedback-hierarchy), [Events and Observers](10-architecture-networking.md#events-and-observers), [Audio Events and Parameters](04-audio-sound-design.md#audio-events-and-parameters) · expose intensity settings · avoid: juicing before tuning, effects that hide threats.

## Response Latency
> The delay between pressing a button and seeing or hearing the result.

Also called input lag. A press has to be read, processed, drawn and displayed, and each stage adds time. Around 100 ms or less reads as instant in ordinary software [2]; action games usually benefit from much less. If jumping feels mushy, measure the delay before changing any physics.

![A timeline at 60 frames per second from button press to screen: waiting to be read up to 17 ms, simulation 17 ms, rendering 17 ms, display about 10 ms, about 60 ms in the worst case.](../assets/02-game-feel-juice/response-latency.svg)

**Agent Spec:** order each frame: read input → simulate → render · first visible or audible response within `1-3 frames` at 60 fps (17-50 ms) · start the sound and pose change at once, even if the gameplay effect lands later · measure end to end with a high-speed camera · pair with: [Frame Pacing](14-performance-budgets.md#frame-pacing), [Audio Formats and Latency](04-audio-sound-design.md#audio-formats-and-latency) · avoid: reading input after simulating, long render queues, windup on movement.

## Easing
> A curve that changes how fast something moves from start to end.

Real objects rarely start and stop at full speed. An easing function takes progress from 0 to 1 and bends it. "Ease in" starts slowly, "ease out" ends slowly, and "back" overshoots before settling. For menus and pickups, ease out is a good default because it moves immediately.

![Six curves of output against time: linear is straight; ease in cubic starts flat; ease out cubic ends flat; ease in out cubic is flat at both ends; ease out back overshoots then returns; ease out bounce rebounds like a dropped ball.](../assets/02-game-feel-juice/easing.svg)

**Agent Spec:** `t = clamp(elapsed/duration, 0, 1)`; `value = a + (b - a) * ease(t)`, without clamping the lerp so overshoot works · quadIn `t²` · cubicOut `1-(1-t)³` · cubicInOut `t<0.5 ? 4t³ : 1-(-2t+2)³/2` · backOut `1 + 2.70158(t-1)³ + 1.70158(t-1)²` [3] · pair with: [Tweening](#tweening) · avoid: ease in on input responses; overshoot on values with hard limits such as health.

## Tweening
> Automatically filling in the values between a start and an end over a set time.

Short for in-betweening. You give a start, an end, a duration and an [easing](#easing) curve, and code does the rest each frame. It animates anything that is a number: position, size, colour, volume. A coin that flies to the score counter instead of vanishing is a tween.

![Dots show a box's position at equal time steps between two points. With linear timing the gaps are equal; with ease out the gaps start wide and shrink as it arrives.](../assets/02-game-feel-juice/tweening.svg)

**Agent Spec:** `tween(target, property, to, duration_ms, ease, delay_ms)` · UI and pickups `100-400 ms` · capture the start value when it begins · a new tween on the same property replaces the old one, starting from the current value · kill tweens when the target is destroyed · choose game time (pauses with game) or real time (menus) · for a moving goal use [Springs](07-animation-motion.md#springs) · avoid: per-frame fixed increments.

## Squash and Stretch
> Flattening on impact and lengthening at speed, so objects feel springy and alive.

A rigid shape that lands and stops looks like a brick. Stretching it along its motion and flattening it on landing suggests weight and energy. Keeping the area about the same sells the effect. Celeste makes its character tall and thin, scale (0.6, 1.4), at the moment of jumping [4].

![A bouncing ball in four poses: stretched tall while falling, squashed wide on contact, stretched again while rising, and round at the top. Width times height stays about constant.](../assets/02-game-feel-juice/squash-and-stretch.svg)

**Agent Spec:** `scale_x, scale_y` with `x*y ≈ 1` (3D: `y = s`, `x = z = 1/sqrt(s)`) · pivot at feet for landings · jump `(0.6, 1.4)`, landing up to `(1.6, 0.4)` scaled by fall speed, return to 1 at `1.75 per second` [4] (those do not preserve area) · subtler for heavy or realistic styles: `±10-20%` · visual only: colliders never scale · pair with: [Animation Principles for Games](07-animation-motion.md#animation-principles-for-games).

## Anticipation and Telegraphing
> A warning pose before an action, so people can read what is coming.

Anticipation is the windup before a move, like crouching before a jump. On enemies it is called telegraphing: the warning that gives the player time to dodge. Bigger attacks usually get longer windups [5]. On the player's own moves keep it very short, or controls feel slow.

![An enemy attack in three stages: a long windup with a raised club and a marked danger zone, a brief strike that fills the zone, then a recovery where the enemy is open to counterattack.](../assets/02-game-feel-juice/anticipation-and-telegraphing.svg)

**Agent Spec:** enemy windup `300-800 ms` light, `800-1500 ms` heavy (must exceed reaction time, about 250 ms, plus travel to safety) · player windup `0-100 ms` · signal with pose + sound + ground marker, not colour alone ([Multi-Channel Cues](13-accessibility-comfort.md#multi-channel-cues)) · lock aim before the strike so dodging works · pair with: [Startup, Active and Recovery](07-animation-motion.md#startup-active-and-recovery), [Attack Tokens](09-game-ai.md#attack-tokens).

## Hit Stop
> A very short freeze on impact that makes a blow feel solid.

Also called hitlag or impact freeze. Attacker and target pause for a few frames at the moment of contact, so the eye registers the hit and reads it as heavy. Stronger hits freeze longer. Super Smash Bros. Ultimate calculates the length from damage, up to a cap [6].

![Two timelines of a sword swing position. Without hit stop the sword passes straight through; with hit stop it holds still at the contact point for about 100 ms before continuing.](../assets/02-game-feel-juice/hit-stop.svg)

**Agent Spec:** light `30-60 ms`, heavy `80-150 ms` (at 60 fps: 2-4 and 5-9 frames) · Smash Ultimate base: `floor((damage*0.65 + 6) * multipliers)` frames at 60 fps, shield ×0.67, electric ×1.5, cap 30 (500 ms) [6] · Celeste freezes 50 ms on dash [4] · freeze attacker and victim, or the whole game; keep input buffering, UI and audio running · time it with unscaled time · avoid: stacking freezes (take the longest), use on rapid-fire hits.

## Screen Shake
> Jolting the camera to make impacts and explosions feel powerful.

A reliable method stores "trauma", a number from 0 to 1 that hits add to and time drains away. Shake strength is trauma squared or cubed, so small knocks barely register while big ones are violent [7]. Smooth noise looks better than fresh random numbers every frame [7]. Always offer a way to turn it down.

![Over time, two hits add trauma, which drains in a straight line. Shake strength, trauma squared, stays much lower for small values. Below, the camera offset wobbles smoothly with that strength.](../assets/02-game-feel-juice/screen-shake.svg)

**Agent Spec:** `trauma = min(1, trauma + 0.2..0.5)`; decays linearly, about `1/s`; `shake = trauma²` (or ³) · `offset = max_offset * shake * noise(seed_i, time*freq)`, one seed per axis [7] · `max_offset: 10-40 px` at 1080p, `roll: 2-6°`, `freq: 10-25 Hz` · 2D: translate + roll; 3D: rotate only [7] · add on top of the follow camera, never into its stored position ([Camera Update Order](06-camera.md#camera-update-order)) · settings slider 0-100% [10].

## Hit Flash
> Briefly tinting a character white or bright to show it was damaged.

A flash answers "did that connect?" instantly, even in a crowded fight. A frame or two of solid white is a common choice [1]. Flashing light can trigger seizures, so never exceed three flashes in any one second unless the flashing area is very small [8], and offer a softer option.

![Three sprites show normal, solid white, normal. Below, a one-second timeline with three spaced flashes is marked safe, and one with eight rapid flashes is marked unsafe.](../assets/02-game-feel-juice/hit-flash.svg)

**Agent Spec:** override sprite or material colour for `50-100 ms` (3-6 frames at 60 fps; 1-2 frames for a subtle version) · global limiter: `≤3 flash onsets per rolling 1000 ms`, counting all sources together [8] · further hits inside the limit extend nothing and skip the flash · avoid full-screen white or saturated red · reduced-flash option: static outline or tint · pair with: [Photosensitivity](13-accessibility-comfort.md#photosensitivity), [Invincibility Frames](08-movement-physics-collision.md#invincibility-frames).

## Knockback and Recoil
> Pushing the target away from a hit, and the attacker back from a shot.

Movement shows force better than numbers do. Knockback throws the thing that was hit; recoil kicks the shooter or the gun backwards [1]. Both make weapons feel different from each other. They also change positions, so decide how much is real gameplay and how much is only drawn.

![A shot travels right. The shooter is nudged left by recoil. The target is thrown right, with ghost positions bunching together as it slows down.](../assets/02-game-feel-juice/knockback-and-recoil.svg)

**Agent Spec:** `v = dir * strength / mass` on hit (replace, don't add, velocity) · decay `v *= exp(-k*dt)`, `k: 8-15 /s`; distance ≈ `v0/k` · control lockout `100-300 ms` · visual recoil: offset the sprite or gun `2-8 px` at 320×180, return with ease out, leaving aim unchanged · sweep against walls · avoid: knocking the player into unavoidable hazards · pair with: [Hit Stop](#hit-stop) first, then knockback.

## Impact Particles and Permanence
> Sparks and debris on impact, plus marks that stay behind afterwards.

Short-lived particles show where and how hard something hit. Permanence means some traces remain: scorch marks, shell casings, fallen pieces [1]. They turn a room into a record of the fight. Keep leftovers duller than live threats so they never hide anything important.

![Two views of the same spot. Left, the moment of impact with bright sparks spraying away from a wall. Right, later, sparks gone but dull debris and a scorch mark remain.](../assets/02-game-feel-juice/impact-particles-and-permanence.svg)

**Agent Spec:** burst `6-30` particles, life `150-600 ms`, spray along surface normal with `±30-60°` spread, shrink or fade over life · decals and debris: ring buffer with a fixed cap (e.g. `200-500`), recycle oldest · pool everything ([Object Pooling](14-performance-budgets.md#object-pooling)) · rest debris as non-colliding · pair with: [Particles and VFX](01-visuals-lighting-shaders.md#particles-and-vfx) · avoid: particles brighter than enemy projectiles, heavy [Overdraw](14-performance-budgets.md#overdraw).

## Slow Motion
> Slowing game time for a moment to highlight something or give time to react.

Time slows for a final blow, a narrow dodge or an aiming mode. Easing into and out of it avoids a jarring jump [1]. Unlike [Hit Stop](#hit-stop), which freezes for a few frames, slow motion keeps everything moving. Sound often slows or muffles too, while menus stay at normal speed.

![A graph of game speed against real time. Speed drops quickly from 100 percent to 25 percent, holds briefly, then eases back up to 100 percent.](../assets/02-game-feel-juice/slow-motion.svg)

**Agent Spec:** `game_dt = real_dt * time_scale`, `time_scale: 0.1-0.5` · ease in `50-100 ms`, hold `200-1000 ms`, ease out `200-500 ms`, all timed in real time · with a fixed timestep, scale the time added to the accumulator, not the step ([Fixed Timestep](08-movement-physics-collision.md#fixed-timestep)) · UI, input and camera controls use real time · one owner resolves overlapping requests (lowest wins) · see [Delta Time](10-architecture-networking.md#delta-time).

## Input Buffering
> Remembering a slightly early button press and performing it as soon as allowed.

Players press the next attack before the current one has finished. Without a buffer the press is thrown away and the game seems to ignore them. The buffer holds it briefly. Braid holds a press for 0.23 s [1]. The jumping version is [Jump Buffering](08-movement-physics-collision.md#jump-buffering).

```mermaid
stateDiagram-v2
  Empty --> Stored: button pressed
  Stored --> Performed: action allowed
  Stored --> Empty: timer runs out
  Stored --> Stored: newer press replaces
  Performed --> Empty
```

**Agent Spec:** `buffer_ms: 100-200` (6-12 frames at 60 fps) · store `(action, time_pressed)`; each step, if the action is legal and `now - time_pressed ≤ buffer_ms`, perform and clear · check also on the step the press arrives · keep timing during hit stop without expiring presses · one slot, latest wins, or a short queue for combos · pair with: [Animation Cancelling](07-animation-motion.md#animation-cancelling) · avoid: buffering across menus, pauses or respawns.

## Haptics
> Vibration and force feedback that let players feel events through the controller or phone.

A crisp tick can confirm a button, and a heavier rumble can sell a crash. Short, clear pulses beat long buzzing; Android's guidance says that for touch feedback, no haptics is better than buzzy haptics [9]. Play them in step with sound and picture, and let players switch them off.

![Two vibration waveforms. A clear click is a short strong pulse that stops quickly. A buzzy one keeps vibrating and rings on long after the input ends.](../assets/02-game-feel-juice/haptics.svg)

**Agent Spec:** event → `(low_motor 0-1, high_motor 0-1, duration_ms)` · UI tick `10-20 ms` (motor may ring `20-50 ms` longer) [9] · hit `50-150 ms`; explosion `200-400 ms` with falling envelope · low motor for weight, high for texture · frequent events weakest [9] · concurrent: take the max, don't sum · stop on pause, focus loss and disconnect · provide intensity setting · never the only cue.

## Combo Feedback
> Rising sounds, counters and effects that reward chaining actions together.

Each success in a quick chain gets slightly bigger than the last: the number grows, the pitch climbs, sparks multiply. Players can hear and see their streak building and want to protect it. A visible timer shows how long they have to continue. Cap the growth so a long combo stays readable.

![Five hits in a row. Each counter step is larger and its sound pitch higher. A shrinking bar below shows the time left to continue the chain.](../assets/02-game-feel-juice/combo-feedback.svg)

**Agent Spec:** `combo += 1` per success; reset after `window_ms: 1000-3000` or on damage · pitch `= 2^(min(combo-1, 12)/12)` (up one semitone per hit, cap one octave) · scale counter `1 + 0.05*min(combo, 10)` with a short pop · milestones every `5-10` add an extra layer · show the window draining · pair with: [Sound Variation](04-audio-sound-design.md#sound-variation) · avoid: unbounded particle or volume growth.

## Feedback Hierarchy
> Give bigger events bigger feedback, so players can tell what matters.

If every coin shakes the screen like a boss dying, nothing stands out and players grow tired. Rank events by importance and frequency: common ones stay quiet, rare ones get many layers. Android's haptics guidance applies the same rule to vibration strength [9]. It is a useful habit for every channel.

![A chart of four events. A footstep uses only quiet sound; a hit adds particles and flash; a kill adds hit stop and shake; a boss defeat adds slow motion, and each column is taller.](../assets/02-game-feel-juice/feedback-hierarchy.svg)

**Agent Spec:** define tiers in one data table: `0 ambient` (sound), `1 action` (+particles), `2 hit` (+flash, 40 ms stop, trauma 0.2), `3 kill` (+100 ms stop, trauma 0.4, haptic), `4 climax` (+slow motion, music stinger) · events reference a tier, not raw values · per-tier cooldown or voice cap · player damage outranks player success · pair with: [Ducking](04-audio-sound-design.md#ducking), [Stingers](05-interactive-generative-music.md#stingers), [Juice](#juice).

## References

1. [Pichlmair and Johansen, *Designing Game Feel: A Survey*](https://arxiv.org/pdf/2011.09201)
2. [Nielsen Norman Group, *Response Times: The 3 Important Limits*](https://www.nngroup.com/articles/response-times-3-important-limits/)
3. [easings.net easing function source](https://raw.githubusercontent.com/ai/easings.net/master/src/easings/easingsFunctions.ts)
4. [Celeste `Player.cs` source](https://raw.githubusercontent.com/NoelFB/Celeste/master/Source/Player/Player.cs)
5. [Game Developer, *The 12 principles of animation in video games*](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games)
6. [SmashWiki, *Hitlag*](https://www.ssbwiki.com/Hitlag)
7. [Squirrel Eiserloh, *Juicing Your Cameras with Math* (GDC 2016 slides)](http://www.mathforgameprogrammers.com/gdc2016/GDC2016_Eiserloh_Squirrel_JuicingYourCameras.pdf)
8. [W3C, *Understanding Three Flashes or Below Threshold*](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)
9. [Android docs, *Haptics design principles*](https://developer.android.com/develop/ui/views/haptics/haptics-principles)
10. [Xbox Accessibility Guideline 117, *Visual distractions and motion*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-117-visual-distractions-motion)
