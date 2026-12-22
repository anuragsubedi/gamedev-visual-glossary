# Game AI

How computer-controlled characters decide what to do, find their way, move in groups and notice things. Good game AI aims to be readable and fun to play against more than to be clever. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Finite State Machines
> A character is in exactly one state at a time, and named events move it to another.

A guard can be patrolling, chasing or attacking, never two at once. Each state holds its own behaviour, and transitions say when to switch, such as "saw the player". This is the simplest way to organise AI and player logic, and it is easy to draw and debug.

```mermaid
stateDiagram-v2
  [*] --> Patrol
  Patrol --> Chase: sees player
  Chase --> Attack: in range
  Attack --> Chase: out of range
  Chase --> Search: lost sight
  Search --> Chase: sees player
  Search --> Patrol: timer ends
```

**Agent Spec:** each state has `enter`, `update(dt)`, `exit` · one current state; evaluate transitions in a fixed priority order, then run `exit → switch → enter` [1] · add hysteresis: enter chase at `8 m`, leave at `12 m` · avoid: piles of booleans; transitions that flip every step · pair with: [Animation State Machines](07-animation-motion.md#animation-state-machines), [Perception](#perception).

## Hierarchical and Stacked States
> Group states that share behaviour, or stack them so you can return to where you were.

Plain state machines get tangled when many states need the same exit, such as "stunned". A hierarchical machine nests states inside a parent that handles shared events once. A stacked machine (pushdown automaton) keeps a pile of states: push "reload" on top, then pop it to resume whatever came before.

```mermaid
stateDiagram-v2
  [*] --> OnGround
  state OnGround {
    [*] --> Idle
    Idle --> Run: move
    Run --> Idle: stop
  }
  OnGround --> Air: jump
  Air --> OnGround: land
```

**Agent Spec:** event goes to the current leaf state; unhandled events pass to its parent [1] · stack: `push(state)`, `pop()`, only the top updates [1] · use a stack for pause, reload, hit reaction, menus · independent concerns (moving and shooting) get two separate machines [1] · avoid: stacks that grow because a state never pops.

## Behaviour Trees
> A tree of tasks checked in priority order, where each task reports success, failure or running.

The tree is visited from the top on each update, called a tick. A **sequence** runs children in order and stops if one fails. A **selector** tries children until one works, so its order is a priority list: attack if possible, otherwise search, otherwise patrol. Small branches can be reused across characters.

```mermaid
flowchart TD
  R{"Selector: first that works"} --> A["Sequence: all must pass"]
  R --> P[Patrol]
  A --> S{Sees player?}
  A --> M[Move into range]
  A --> F[Fire]
```

**Agent Spec:** `tick() -> SUCCESS | FAILURE | RUNNING` [2] · sequence: stop on first non-success · selector: return first child that is SUCCESS or RUNNING [2] · decorators wrap one child (invert, repeat, cooldown) · tick at `5-20 Hz`, stagger agents · decide whether higher branches can interrupt a running lower one, and clean up when they do · avoid: omitting RUNNING.

## Utility AI
> Give every possible action a score for the current situation and pick the best one.

Instead of fixed rules, each action is rated from 0 to 1. A response curve turns a fact such as health into desire: healing matters little at full health and a lot when nearly dead. The result feels flexible, because behaviour shifts smoothly as conditions change.

![Three curves turn health into scores for heal, attack and flee. At 40 percent health the bars show attack scoring highest, so it wins.](../assets/09-game-ai/utility-ai.svg)

**Agent Spec:** normalise inputs to `0-1` · shape with linear, power or logistic curves [3] · combine factors per action (average or multiply) · pick max, or weighted random among scores within `10%` of the best [3] · add inertia [3], such as `+0.1-0.25` on the current action, so choices do not flicker · log every score for debugging.

## Goal-Oriented Action Planning
> Give the AI a goal and a list of actions, and let it work out the steps itself.

Often shortened to GOAP. Each action states what it needs and what it changes, for example "chop wood needs an axe and gives wood". A planner searches for the cheapest chain that reaches the goal. Designers add actions without wiring every combination, though the results are harder to predict.

![Goal: a lit fire. The chosen plan is get axe, chop wood, light fire with total cost 6. The other plan, gather twigs then light fire, costs 9.](../assets/09-game-ai/goap.svg)

**Agent Spec:** world state = key/value facts · action = `preconditions, effects, cost` · search action chains with [A*](#a-star-pathfinding), often backwards from the goal · the game F.E.A.R. used this with only three movement and animation states [4] · replan when a precondition breaks; cap plan depth `4-6` and budget searches per frame.

## Grid Search: BFS and Dijkstra
> Spread outward from the start until you reach the goal, counting steps or movement costs.

A map can be treated as a graph: places joined by possible moves. Breadth-first search (BFS) explores in rings and finds the path with the fewest steps. Dijkstra's algorithm also counts how expensive each step is, so it will walk around mud or lava when that is cheaper.

![The same map with a patch of mud that costs 5 per cell. BFS goes straight through: 9 steps, cost 25. Dijkstra goes around: 15 steps, cost 15.](../assets/09-game-ai/grid-search.svg)

**Agent Spec:** BFS: FIFO queue, `came_from` map, mark visited when queued; correct only for equal costs · Dijkstra: priority queue on `cost_so_far`; relax neighbour if `new_cost < cost_so_far[n]`; costs must be non-negative [5] · rebuild path by following `came_from` back from goal · run BFS once from a source to query many distances.

## A-Star Pathfinding
> A shortest-path search that uses a guess of the remaining distance to explore less.

Written A*. It works like Dijkstra, but prefers cells that also look closer to the goal. The guess is called a heuristic. If it never overestimates the true distance, the path found is still a shortest one. It is the default choice for finding a route from one point to another.

![Both searches find an equally short path around a wall. Dijkstra examines 67 cells; A* examines only 31.](../assets/09-game-ai/a-star.svg)

**Agent Spec:** priority `f = g + h`; optimal if `h` never overestimates [5] · heuristic: Manhattan for 4-way grids [5], octile for 8-way, straight-line for free movement · `h = 0` gives Dijkstra · break ties toward lower `h` · smooth the path afterwards · avoid: replanning every frame; spread requests over frames and cap node expansions.

## Navigation Meshes
> A map of walkable floor as large polygons, used for pathfinding in 3D and open spaces.

Often shortened to navmesh. Covering a room in tiny grid cells is wasteful and makes movement look jagged. A navmesh describes the floor with a few large convex shapes, where any two points inside one shape can be walked between directly. Tools usually build it from the level geometry.

![Walkable floor split into four large polygons around an obstacle. A path bends at the obstacle corners from start to goal.](../assets/09-game-ai/navmesh.svg)

![Blue 3D steps and ramps with a translucent, triangulated surface laid over the areas a character can walk on.](../assets/09-game-ai/examples/navmesh-on-steps.jpg)

*Real example: a baked navigation mesh drawn over the level it covers. Image: [Godot docs](https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_using_navigationmeshes.html), CC BY 3.0.*

**Agent Spec:** build: voxelise geometry, keep walkable surfaces, form regions, then convex polygons [6] · bake per agent size: `radius`, `height`, `max_step`, `max_slope` · query: [A*](#a-star-pathfinding) over polygon adjacency, then string-pull (funnel) through shared edges · add links for jumps and ladders · re-bake changed tiles only.

## Flow Fields
> Store one arrow per cell pointing toward the goal, so any number of units can follow it.

Running a separate path search for hundreds of units is expensive. A flow field runs one search outward from the goal, then each cell records which neighbour is closer. Units simply read the arrow under their feet. It suits crowds, swarms and strategy games where many share a destination.

![A grid with two walls. Every open cell has an arrow leading toward one goal. Three agents starting in different places follow the arrows there.](../assets/09-game-ai/flow-field.svg)

**Agent Spec:** cost field (cell cost, one value = impassable) [8] → integration field (Dijkstra from goal) → direction to lowest neighbour [7] · recompute on goal or map change, not per unit · split large maps into sectors, e.g. `10×10` cells [8] · interpolate neighbouring arrows for smooth motion · block diagonal moves past wall corners.

## Steering Behaviours
> Small movement rules that nudge a character's velocity instead of snapping it into place.

A path says where to go; steering says how to move there believably. Each rule computes the velocity the character wants, and the difference from its current velocity becomes a limited push. Seek heads at a target, arrive brakes on the way in, flee runs away, and wander drifts.

![Two simulated agents start with the same velocity. Seek runs at full speed, so it overshoots the target and swings back and forth. Arrive slows inside a marked circle and stops on it.](../assets/09-game-ai/steering-behaviours.svg)

**Agent Spec:** `desired = normalize(target - pos) * max_speed`; `steering = clamp_len(desired - vel, max_force)`; `vel = clamp_len(vel + steering/mass*dt, max_speed)` [9] · arrive: `speed = min(max_speed, max_speed*dist/slow_radius)` [9] · pursue: aim at `target + target_vel*T` [9] · blend by weights or priority; avoidance goes first.

## Flocking
> Three simple neighbour rules make a group move like birds or fish.

No leader plans the shape. Each member looks only at those nearby and applies separation (do not crowd), alignment (match their heading) and cohesion (stay with them). Lifelike group motion appears from the combination. Craig Reynolds called the simulated creatures "boids".

![A simulation of 34 boids. At the start headings are random; after 400 steps they have gathered into one group pointing the same way.](../assets/09-game-ai/flocking.svg)

**Agent Spec:** per neighbour within a radius and view angle: separation = sum of away-vectors weighted by inverse distance; alignment = `avg_velocity - velocity`; cohesion = seek average position [9] · weighted sum, then clamp force and speed · separation radius smaller than the others · use [Spatial Partitioning](14-performance-budgets.md#spatial-partitioning) to avoid `O(n²)`.

## Perception
> What a character can see or hear, so it reacts only to things it could plausibly notice.

AI that always knows where you are feels like cheating. Give each character senses: a viewing distance, a viewing angle and a line-of-sight check, plus hearing for noises. Better still, let suspicion build up over time, and remember where the target was last seen.

![A guard's view cone, cut off by a wall. A target in the open cone is seen, one behind the wall is hidden, and one behind the guard is outside the cone.](../assets/09-game-ai/perception.svg)

**Agent Spec:** test cheapest first: distance → angle `dot(forward, dir) ≥ cos(fov/2)` → [raycast](08-movement-physics-collision.md#raycasts-and-shapecasts) [10] · prefer a `0-1` certainty with several vision zones over yes/no [10] · `detect_time: 0.5-2 s`, faster when near or moving; decay when hidden · store `last_known_pos` · check at `5-10 Hz` · 3D: ray to head and torso.

## Attack Tokens
> Limit how many enemies may attack at once, so a crowd stays fair to fight.

If ten enemies swing together the player cannot respond. With tokens, an enemy must claim a permit before attacking and hand it back afterwards. The others circle, taunt or reposition, so the fight still looks busy. The one-at-a-time version is known as the "Kung-Fu Circle".

![A player surrounded by six enemies. Two hold tokens and attack; four wait on an outer ring.](../assets/09-game-ai/attack-tokens.svg)

**Agent Spec:** manager owns `capacity`; `request(weight)` succeeds if `used + weight ≤ capacity` · release on finish, stagger or death, with a timeout · heavier enemies or attacks cost more; separate budgets for standing close and for attacking [11] · scale capacity with difficulty [11] · favour on-screen and near enemies · [telegraph](02-game-feel-juice.md#anticipation-and-telegraphing) every granted attack.

## References

1. [Robert Nystrom, *Game Programming Patterns*: State](https://gameprogrammingpatterns.com/state.html)
2. [Alex Champandard and Philip Dunstan, *The Behavior Tree Starter Kit* (Game AI Pro)](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter06_The_Behavior_Tree_Starter_Kit.pdf)
3. [David Graham, *An Introduction to Utility Theory* (Game AI Pro)](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter09_An_Introduction_to_Utility_Theory.pdf)
4. [Jeff Orkin, *Three States and a Plan: The A.I. of F.E.A.R.*](https://pages.cs.wisc.edu/~dyer/cs540/handouts/gdc2006_orkin_jeff_fear.pdf)
5. [Red Blob Games, *Introduction to A\**](https://www.redblobgames.com/pathfinding/a-star/introduction.html)
6. [Recast Navigation](https://recastnav.com/)
7. [Red Blob Games, *Flow Field Pathfinding for Tower Defense*](https://www.redblobgames.com/pathfinding/tower-defense/)
8. [Elijah Emerson, *Crowd Pathfinding and Steering Using Flow Field Tiles* (Game AI Pro)](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf)
9. [Craig Reynolds, *Steering Behaviors for Autonomous Characters*](https://www.red3d.com/cwr/steer/gdc99/)
10. [Steve Rabin, *Vision Zones and Object Identification Certainty* (Game AI Pro 2)](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter04_Vision_Zones_and_Object_Identification_Certainty.pdf)
11. [Michael Dawe, *Beyond the Kung-Fu Circle* (Game AI Pro)](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter28_Beyond_the_Kung-Fu_Circle_A_Flexible_System_for_Managing_NPC_Attacks.pdf)
