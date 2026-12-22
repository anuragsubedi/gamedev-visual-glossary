# Architecture & Networking

How a game's code is organised so it can grow, and how several computers keep one shared game in step over a slow, unreliable internet. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Game Loop
> The repeating cycle that reads input, updates the world and draws it, until the game quits.

An ordinary program can wait for you to do something. A game keeps running: enemies move and animations play even when you touch nothing. The loop drives all of that. Most engines provide it, and call your code at set points inside it.

```mermaid
flowchart TD
  I[Read input] --> C{"Enough time for a step?"}
  C -->|Yes| U[Update one fixed step]
  U --> C
  C -->|No| R[Draw, blending states]
  R --> I
```

**Agent Spec:** order: input → 0 or more fixed updates → render · fixed update with variable render is the robust default [1] · cap catch-up updates per frame (e.g. `5`) so a slow machine slows down instead of locking up [1] · details: [Fixed Timestep](08-movement-physics-collision.md#fixed-timestep) · avoid: game logic inside drawing code; blocking calls in the loop.

## Delta Time
> The seconds since the last frame, used so speed does not depend on frame rate.

Frames do not arrive at a steady rate, and screens differ. If a character moves a fixed distance each frame, a fast computer makes it faster. Multiplying a per-second speed by the frame's duration fixes that. Delta time alone does not make physics stable or repeatable; use fixed steps for that.

![After one second, moving 2 pixels per frame covers far more at 144 fps than at 30 fps. Moving 200 pixels per second times delta time covers the same distance at both.](../assets/10-architecture-networking/delta-time.svg)

**Agent Spec:** `velocity += acceleration*dt`, then `pos += velocity*dt`; `dt` in seconds · clamp `dt ≤ 0.1-0.25 s` after pauses and hitches · do not scale mouse deltas or one-off impulses · smoothing: `a = 1 - exp(-k*dt)`, not a constant lerp factor · simulation: use a [fixed step](08-movement-physics-collision.md#fixed-timestep); variable steps can go unstable [1].

## Component Pattern
> Build each game object by snapping together small parts that each do one job.

Inheritance ("a flying enemy is a kind of enemy") breaks down when you want a flying crate that also talks. With components, an object is a container, and abilities are pieces you add: movement, health, input. Each piece deals with one concern and can be reused on anything.

![A player, an enemy and a crate, each built from a different set of parts. Movement and health are reused; the player has input, the enemy has AI.](../assets/10-architecture-networking/component-pattern.svg)

**Agent Spec:** one component per domain (input, physics, render, audio) so domains stay decoupled [2] · communicate by shared entity state, direct reference, or [events](#events-and-observers) · composition first, shallow inheritance only · avoid: a single "God object" script; components that all reach into each other · not the same as [ECS](#entity-component-system).

## Entity Component System
> Entities are IDs, components are plain data, and systems process everything with matching data.

Often shortened to ECS. Unlike the component pattern, components hold no behaviour. A movement system simply asks for everything with a position and a velocity. This keeps data together in memory, which helps when there are thousands of objects, at the cost of a less familiar style.

![A table of four entities and their components. The movement system handles only the player, arrow and bat, which have both position and velocity; the tree is skipped.](../assets/10-architecture-networking/entity-component-system.svg)

**Agent Spec:** `entity = id`; component = data struct; `system(query)` runs over matches [3] · a unique set of component types is an archetype [4] · fix system order explicitly · queue adds and removes until the loop over entities ends · worth it for `1000s` of similar objects; otherwise [components](#component-pattern) are simpler.

## Scenes and Prefabs
> Save a configured object or level once, then place as many copies as you like.

A scene is a tree of objects loaded together, such as a level or menu. A prefab (some engines call it a scene too) is a reusable template, such as an enemy with its parts already set up. Edit the template and every copy updates, while individual copies can still change selected values.

![One enemy template with 30 health is placed three times. Two copies match it; the third overrides its colour, size and health to 90.](../assets/10-architecture-networking/scenes-and-prefabs.svg)

**Agent Spec:** prefab = hierarchy + default values; instance = reference + overrides only · nest prefabs rather than copy them · keep each runnable alone for testing · spawn through one factory function; reuse via [Object Pooling](14-performance-budgets.md#object-pooling) · avoid: editing shared data at runtime on one instance.

## Events and Observers
> Announce that something happened and let any interested code respond.

Picking up a coin should update the score, play a sound and show a sparkle. If the player code calls all three directly, it becomes tangled with each. Instead it announces "coin taken", and each system subscribes. Adding a fourth reaction needs no change to the player.

![The player announces coin taken. Score, sound and sparkle listeners each react; the sender does not know who is listening.](../assets/10-architecture-networking/events-and-observers.svg)

**Agent Spec:** `subscribe(event, fn)`, `emit(event, payload)` · plain observers run synchronously inside `emit`, so keep handlers short [5] · unsubscribe on destroy, or dead listeners linger [5] · queue events when order or timing matters · avoid: event chains that trigger each other; using events where one direct call is clearer.

## Command Pattern
> Turn each action into an object that can be stored, sent, replayed or undone.

Instead of "the A key calls jump", the key creates a jump command which something then carries out. Because the request is now data, you can rebind keys, let AI issue the same commands as a player, record a replay, or keep a history for undo.

```mermaid
flowchart TD
  K[Keys] --> C[Command]
  A[AI] --> C
  N[Network] --> C
  C --> E[Execute on actor]
  E --> H[History]
  H -->|undo| E
```

**Agent Spec:** `command { execute(actor), undo() }` [6] · store prior values needed to undo, not just the input · history stack plus redo stack; clear redo on a new command · replays need [seeded randomness](#seeded-randomness) and a deterministic simulation · pair with: [Input Remapping](13-accessibility-comfort.md#input-remapping).

## Data-Driven Design
> Keep numbers and content in data files, so designers can change the game without changing code.

If every enemy is its own block of code, adding one is a programming job. If an enemy is a row of values (health, speed, sprite), one piece of code can run them all. Balancing becomes editing a table, and mistakes are easier to spot side by side.

![A table lists slime, wolf and golem with health and speed. The same code turns each row into a differently sized and coloured enemy.](../assets/10-architecture-networking/data-driven-design.svg)

**Agent Spec:** define a type record once, instances point to it (type object) [7] · formats: engine resources, JSON, CSV · validate on load with clear errors and defaults · hot-reload in development · give entries stable string IDs · avoid: magic numbers in code; inventing a scripting language too early.

## Seeded Randomness
> Start a random number generator from a chosen number to get the same results again.

Computer randomness is a sequence calculated from a starting value, the seed. The same seed gives the same sequence. That lets players share a level code, lets you reproduce a bug, and lets two machines generate identical worlds without sending them.

![Seed 7 generates a map; seed 7 again generates exactly the same one. Seed 8 generates a different map.](../assets/10-architecture-networking/seeded-randomness.svg)

**Agent Spec:** own generator instances, one stream per system (map, loot, effects) so extra calls in one do not shift others · save seed **and** generator state [8] · shuffle bag: deal a shuffled list, refill when empty, to prevent streaks [8] · avoid: assuming a seed alone gives determinism; update order and floating point also matter.

## Save Systems
> Turn the parts of the game worth keeping into a file, and rebuild the game from it.

A save is not a photo of memory. It records facts such as position, inventory and which doors are open, and loading creates fresh objects from them. Saves outlive game versions and crashes, so plan for both from the start.

```mermaid
flowchart TD
  S[Collect state] --> Z[Serialise with version]
  Z --> T[Write temp file]
  T --> M[Replace old save]
  M --> L[Load and check version]
  L --> U[Upgrade old data]
  U --> B[Rebuild objects]
```

**Agent Spec:** save plain data and stable IDs, never object references · include `version`; migrate step by step · write to a temp file, then atomic rename; keep `1-3` backups · text formats are easy to debug but limited in types; binary is smaller [9] · autosave at checkpoints · treat loaded data as untrusted.

## Authoritative Server
> One trusted computer decides what really happened; players send it requests.

If each player's machine could declare its own position and health, a cheater could declare anything. With an authoritative server, clients send inputs such as "move right", the server runs the rules, and sends back the result. It may be a dedicated machine or one player's computer acting as host.

![A client sends a key press and the server replies with the resulting position. A client claim of being at the goal is rejected.](../assets/10-architecture-networking/authoritative-server.svg)

**Agent Spec:** client → `{seq, input}` per fixed step; server validates, simulates, sends snapshots [10] · never accept client position, damage or inventory as fact · rate-limit and range-check inputs · tick `20-60 Hz` · on its own this adds a round trip of input delay: add [Client Prediction](#client-prediction) · alternative: peer-to-peer [Lockstep and Rollback](#lockstep-and-rollback).

## Client Prediction
> Move your own character immediately, then correct it if the server disagrees.

Waiting for the server makes every press feel late. So the client guesses the result by running the same movement rules at once. When the server's answer arrives, it describes the past; the client takes that state and re-applies the inputs the server has not seen yet.

![With a 100 ms round trip, a waiting client does not move until the reply. A predicting client moves at the moment of the key press and checks against the reply later.](../assets/10-architecture-networking/client-prediction.svg)

**Agent Spec:** number each input; keep unacknowledged ones · on snapshot: `state = server_state`; drop inputs `≤ last_processed_seq`; replay the rest [10] · same movement code and fixed step on both sides · hide small errors over `100-200 ms`; snap large ones · predict only your own actions.

## Entity Interpolation
> Draw other players slightly in the past, gliding between positions already received.

Updates from the server arrive only a few times a second, and unevenly. Showing each one as it lands makes others teleport. Holding the view back a little means there are usually two known positions to blend between, so motion looks smooth without guessing.

![Snapshots arrive every 100 ms. At time 250 ms the other player is drawn at the 150 ms position, between the 100 and 200 ms snapshots.](../assets/10-architecture-networking/entity-interpolation.svg)

**Agent Spec:** buffer timestamped snapshots; `render_time = server_time - delay`; lerp the two around it (slerp rotations) · `delay ≥ 1-2 snapshot intervals`; e.g. 100 ms at 10 updates/s [11] · missing data: extrapolate briefly (dead reckoning [11]), then freeze · differs from [prediction](#client-prediction), which covers your own character.

## Lag Compensation
> The server rewinds others to what the shooter saw before deciding whether a shot hit.

Because of delay and interpolation, you aim at where a target was a moment ago. Without help you would have to lead every shot by your ping. The server keeps a short history and checks the hit against it. The cost: a target can occasionally be hit just after reaching cover.

![The shooter aims at the target where it appears. 100 ms later the target has moved on, so the server rewinds it to the seen position and confirms the hit.](../assets/10-architecture-networking/lag-compensation.svg)

**Agent Spec:** keep hitbox history `0.5-1 s` · on fire: `t = shot_time_as_seen` (includes latency and interpolation delay); rewind targets, test, restore [12] · cap rewind, e.g. `200-300 ms` · validate that the client's timestamp is plausible · apply damage in the present.

## Lockstep and Rollback
> Send only inputs between players; either wait for them, or guess and redo.

If every machine runs the same rules on the same inputs, only button presses need to travel. **Lockstep** waits for everyone's input before advancing, so lag causes pauses or input delay. **Rollback** guesses the other player's input and carries on; if wrong, it restores an earlier state and re-runs, unseen.

![Lockstep stalls after frame 2 until the remote input arrives. Rollback continues with guesses for frames 3 to 5, finds them wrong, and re-runs those frames with the real input.](../assets/10-architecture-networking/lockstep-and-rollback.svg)

**Agent Spec:** both need a deterministic simulation; floating point may differ across builds and hardware [13] · lockstep: add a playout delay (example: 100 ms) and resend recent inputs over UDP [13] · rollback: save/load state, step without rendering, predict "same as last input" [14] · `input_delay: 1-3 frames`, `max_rollback: ~7 frames` · avoid re-triggering sounds on replay.

## References

1. [Robert Nystrom, *Game Programming Patterns*: Game Loop](https://gameprogrammingpatterns.com/game-loop.html)
2. [Robert Nystrom, *Game Programming Patterns*: Component](https://gameprogrammingpatterns.com/component.html)
3. [Bevy docs, *ECS*](https://bevy.org/learn/quick-start/getting-started/ecs/)
4. [Unity Entities docs, *Entity component system introduction*](https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/concepts-ecs.html)
5. [Robert Nystrom, *Game Programming Patterns*: Observer](https://gameprogrammingpatterns.com/observer.html)
6. [Robert Nystrom, *Game Programming Patterns*: Command](https://gameprogrammingpatterns.com/command.html)
7. [Robert Nystrom, *Game Programming Patterns*: Type Object](https://gameprogrammingpatterns.com/type-object.html)
8. [Godot docs, *Random number generation*](https://docs.godotengine.org/en/stable/tutorials/math/random_number_generation.html)
9. [Godot docs, *Saving games*](https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html)
10. [Gabriel Gambetta, *Client-Side Prediction and Server Reconciliation*](https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html)
11. [Gabriel Gambetta, *Entity Interpolation*](https://www.gabrielgambetta.com/entity-interpolation.html)
12. [Gabriel Gambetta, *Lag Compensation*](https://www.gabrielgambetta.com/lag-compensation.html)
13. [Glenn Fiedler, *Deterministic Lockstep*](https://gafferongames.com/post/deterministic_lockstep/)
14. [GGPO, *Rollback networking SDK*](https://www.ggpo.net/)
