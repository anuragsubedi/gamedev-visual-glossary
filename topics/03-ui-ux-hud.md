# UI, UX & HUD Paradigms

UI (user interface) is everything that shows information or accepts input: menus, prompts, bars and markers. UX (user experience) is how it feels to use. The HUD (heads-up display) is the part that stays on screen during play. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Diegetic and Non-Diegetic UI
> Whether a piece of information lives inside the game's story, its 3D world, both or neither.

Diegetic UI exists in the story and in the world, such as an ammo counter printed on a gun. Non-diegetic UI is a flat overlay only the player sees. Spatial UI floats in the world but no character sees it. Meta UI belongs to the story but is drawn flat, like a phone screen. These four names simplify a finer research model, which treats red screen edges for damage as a separate "meta-perception" case [1].

![Four versions of one scene. Non-diegetic: a health bar in the screen corner. Diegetic: health lights on the character's backpack. Spatial: a ring drawn on the ground under the character. Meta: the character's phone shown as a flat overlay.](../assets/03-ui-ux-hud/diegetic-ui.svg)

**Agent Spec:** classify each element by `in_fiction: bool` × `in_world_3d: bool` [1] · default to overlay for precise or urgent data · diegetic needs: minimum on-screen size, visibility at every camera angle, fallback overlay toggle · 2D games have world-anchored UI but no depth · avoid: assuming diegetic always reads better; hiding critical data behind geometry. Pair with [HUD Layout](#hud-layout).

## HUD Layout
> Put persistent information around the edges, grouped by meaning, and keep the middle clear.

The HUD is what players glance at without stopping play. The centre of the screen is where the action and their eyes are, so status sits near the edges. Group related things together: health with stamina, ammo with weapon. Show only what helps a decision right now, and fade the rest.

![A game screen with health and stamina bottom left, ammo bottom right, a minimap top right, an objective top left, an interaction prompt low in the middle, and a dashed central zone kept empty.](../assets/03-ui-ux-hud/hud-layout.svg)

**Agent Spec:** zones: vitals one bottom corner · resources opposite · navigation top · prompt lower centre · keep central `40-50 %` of width and height free of persistent UI · hide full or idle bars after `2-4 s`, fade `150-300 ms` · split screen: lay out per viewport · pair with [Safe Areas](#safe-areas), [Anchors and UI Scaling](#anchors-and-ui-scaling) · avoid: more than 5-7 persistent elements.

## Safe Areas
> Keep important UI away from screen edges that may be cut off or covered.

Some TVs crop the picture edges, and phones have rounded corners, camera cut-outs and a home bar. A safe area is the rectangle that stays visible. TV guides from Microsoft and Android suggest about 5% margins [2][3]. On phones, ask the system for the insets instead of guessing. Backgrounds should still fill the whole screen.

![A television with a dashed rectangle inset 5 percent from each edge, and a phone whose safe rectangle avoids a camera cut-out on the left and a home bar at the bottom.](../assets/03-ui-ux-hud/safe-areas.svg)

**Agent Spec:** TV: inset text and controls `5 %` per side = `48×27 units at 960×540` [2][3] (`96×54 px` at 1920×1080) · tvOS: `60 pt` top/bottom, `80 pt` sides [4] · mobile: read runtime safe-area insets, recompute on rotate [4] · backgrounds full bleed · offer a margin slider `0-10 %` · avoid: one hardcoded margin for every device.

## Anchors and UI Scaling
> Pin UI to a corner or edge and scale it, so one layout fits many screen shapes.

Screens differ in size and shape, so fixed pixel positions drift or fall off. An anchor is the point of the screen an element measures from, such as the bottom right corner. A pivot is the point on the element placed there. Scaling then resizes everything relative to a reference resolution, the size you designed at.

![The same HUD on 16:9, 19.5:9 and 21:9 screens. Health stays in the top left, the map in the top right, the action button bottom right and the prompt bottom centre.](../assets/03-ui-ux-hud/anchors.svg)

**Agent Spec:** `top_left = parent_size*anchor(0..1) + offset - size*pivot(0..1)` · reference `1920×1080` · `scale = (W/Wref)^(1-m) * (H/Href)^m`, `m: 0 width, 1 height`, blended in log space [5] · `m = 1` suits landscape games on wide screens · cap HUD width on ultrawide · avoid: absolute pixel coordinates; confusing anchor with pivot.

## Visual Hierarchy
> Make the most important thing the easiest to see, then the next, and so on.

Players scan a screen rather than read it. Size, contrast, colour, position, space and motion tell the eye where to go first. If everything is large and bright, nothing stands out. A good test is to blur the screen: the most important element should still be obvious, for example the Retry button after a defeat.

![Two defeat screens. In the first, the title and three buttons all look alike. In the second, a large title leads to one bright Retry button, with quieter Settings and Quit options below.](../assets/03-ui-ux-hud/visual-hierarchy.svg)

**Agent Spec:** max `3` levels per screen · one primary action · size steps `≥ 1.25×` · spacing inside a group smaller than between groups · reserve accent colour and motion for the top level · check: grayscale + blur, primary still first · pair with [Feedback Hierarchy](02-game-feel-juice.md#feedback-hierarchy), [Value Contrast and Silhouette](01-visuals-lighting-shaders.md#value-contrast-and-silhouette).

## Contrast and Legibility
> Text and icons must stand out from whatever happens to be behind them.

Game backgrounds move and change, so white text that reads well in a cave vanishes against snow. Contrast ratio measures the brightness difference between two colours, from 1:1 (invisible) to 21:1 (black on white). An outline or a dark backing panel keeps the ratio high anywhere. Size matters too, especially on a TV.

![The words AMMO 24 over a pale sky three ways: plain white text that nearly disappears, white text with a dark outline, and white text on a dark panel with a much higher contrast ratio.](../assets/03-ui-ux-hud/contrast.svg)

**Agent Spec:** `ratio = (L1+0.05)/(L2+0.05)`, L = relative luminance · guideline targets: text `≥ 4.5:1`, large text `≥ 3:1`, high-contrast mode `≥ 7:1` [6] · meaningful icons and control borders `≥ 3:1` [8] · test the worst background area [6] · minimum text height `26 px` console, `18 px` PC, at 1080p [7] · pair with [Text Scaling](13-accessibility-comfort.md#text-scaling).

## Interaction States
> Every control should visibly change when it is focused, pressed, disabled or busy.

A button that looks the same before and after a press leaves players unsure and pressing again. Give each state its own look, and do not rely on colour alone: add an outline, a size change or an icon. React within about a tenth of a second so it feels instant [9]. A disabled control should say why.

```mermaid
stateDiagram-v2
  [*] --> Normal
  Normal --> Focused: hover or focus
  Focused --> Normal: leave
  Focused --> Pressed: press
  Pressed --> Busy: release
  Pressed --> Focused: slide off
  Busy --> Focused: done
  Normal --> Disabled: unavailable
  Disabled --> Normal: available
```

**Agent Spec:** states: `normal, focused, pressed, busy, disabled` (+`selected`) · visual change `≤ 100 ms` [9] · over `1 s` show a busy indicator; over `10 s` show progress [9] · fire on release, cancel if pointer leaves · block repeat input while busy · pair each state with sound · avoid: hover-only cues on gamepad or touch.

## Focus Navigation
> With a gamepad or keyboard, one control is highlighted and directions move that highlight.

There is no pointer on a controller, so the game must always show where you are. The highlight is called focus. Pressing right should move to the thing that looks to the right. A simple list usually wraps from bottom to top, while a grid usually stops at its edges [10].

![A vertical list where pressing down on the last item loops to the first, beside a 3 by 2 grid where a thick ring marks the focused tile and arrows lead to its neighbours, stopping at the edges.](../assets/03-ui-ux-hud/focus-navigation.svg)

**Agent Spec:** exactly one focused control per screen; set it on open, restore on return · move to the nearest control in the pressed half-plane, `score = along + 2*across` · wrap linear lists, not grids [10] · all actions reachable with digital input [10] · hold repeat: delay `400 ms`, then every `100 ms` · avoid: focus lost when the focused item is removed.

## Menu Flow
> The map of screens and how the player moves between them, always with a way back.

Menus work best as a stack: opening a screen puts it on top, and Back removes it and returns to exactly where you were. Keep the path into play short, and keep settings reachable from the pause menu. Draw the flow before building screens, so dead ends and missing Back paths show up early.

```mermaid
stateDiagram-v2
  [*] --> Title
  Title --> Playing: Start
  Title --> Settings: Settings
  Settings --> Title: Back
  Playing --> Paused: Pause
  Paused --> Playing: Resume
  Paused --> PauseSettings: Settings
  PauseSettings --> Paused: Back
```

**Agent Spec:** `stack<Screen>`; `push(s)`, `pop()` restores prior focus · Back/Cancel closes the top layer only · modal blocks input below · pause sets game time scale to 0 while UI uses unscaled time · every submenu has a route to the main menu [10] · start play without deep menus [11] · pair with [Finite State Machines](09-game-ai.md#finite-state-machines).

## Confirmation and Undo
> Ask before serious, permanent actions, and prefer letting players undo the rest.

A "Delete save?" box can rescue hours of progress. A box on every small action teaches players to press Yes without reading. Name the outcome on the buttons, such as "Delete save" and "Keep save", and highlight the safe one. Where possible, do the action at once and offer Undo instead [12].

```mermaid
flowchart TD
  A[Player picks an action] --> B{Can it be undone?}
  B -->|Yes| C[Do it, offer Undo]
  B -->|No| D{Serious loss?}
  D -->|No| E[Just do it]
  D -->|Yes| F[Ask: name the outcome]
  F -->|Confirm| G[Do it]
  F -->|Cancel| H[Change nothing]
```

**Agent Spec:** confirm only destructive, costly or irreversible actions [12] · buttons name outcomes; default focus on the safe one [12] · hold-to-confirm `500-1500 ms` with fill, plus a non-hold option ([Hold, Toggle and Repeat](13-accessibility-comfort.md#hold-toggle-and-repeat)) · undo window `5-10 s` · avoid: "Are you sure? Yes/No".

## Onboarding Prompts
> Teach one thing at the moment it is needed, then let the player try it.

Long instruction screens get skipped and forgotten. A short prompt such as "Press to jump", shown beside the first gap, is learned by doing. Once the player succeeds, remove it, then ask for the same move in a harder setting. Let players look up controls again later, for when they return after a break.

![Three steps. First a jump prompt appears beside a small gap. Then the player practises a wider gap with no prompt. Finally the jump is combined with avoiding a spike.](../assets/03-ui-ux-hud/onboarding.svg)

**Agent Spec:** per skill: `trigger → prompt → success test → dismiss` · one new verb at a time · skip the prompt if the player already did it · reshow after `2-3` failures or `10 s` idle · persist `learned[skill]` in save · offer replayable tutorial and control reference [11] · pair with [Introduce, Develop, Twist, Conclude](11-level-world-design.md#introduce-develop-twist-conclude).

## Input Glyph Switching
> Show button icons that match the device the player is using right now.

A glyph is the small picture of a key or button in a prompt. Telling a keyboard player to "press A" is confusing, so watch which device sent the last real input and swap every icon to match. Icons must also follow remapped controls, and different gamepad brands label the same button differently [13].

```mermaid
stateDiagram-v2
  [*] --> Keyboard
  Keyboard --> Gamepad: button or stick
  Gamepad --> Keyboard: key or mouse
  Keyboard --> Touch: screen touch
  Gamepad --> Touch: screen touch
  Touch --> Gamepad: button or stick
  Touch --> Keyboard: key or mouse
```

**Agent Spec:** glyph = `lookup(action binding, device type)`, never hardcoded text · switch on button press, `stick > 0.25`, or mouse move `> 5 px` · hold `500 ms` before switching again · refresh on device plug/unplug · update hints after remap [17] · per-brand icon sets [13] · pair with [Input Remapping](13-accessibility-comfort.md#input-remapping).

## Touch Controls
> On-screen sticks and buttons sized and placed for thumbs.

Touch screens give no physical edges to feel, so controls must be large, apart and where thumbs naturally rest, usually the lower corners. Thumbs also hide what is under them, so keep key action out of those corners. Apple suggests 44×44 points for frequent game controls [14] and Android 48×48 dp [15]; both units stay a similar physical size across screens.

![A landscape phone with a movement stick in the lower left, three action buttons in the lower right, shaded thumb reach arcs, and a clear playing area in the middle.](../assets/03-ui-ux-hud/touch-controls.svg)

**Agent Spec:** min target `44×44 pt` (iOS frequent), `28×28 pt` secondary [14]; `48×48 dp` Android [15]; web floor `24×24 CSS px` [16]; `15 mm` phones, `24 mm` tablets (Xbox guide) [17] · hit area ≥ art · stick: floating origin, deadzone `0.15`, radius `60 pt` · menu buttons fire on release [17] · let players move and resize controls [17].

## Health Bars and Chip Damage
> The bar drops at once, and a second trailing strip shows how much was just lost.

A health bar shows remaining health as a filled fraction. If it jumps straight to the new value, players may not notice how hard the hit was. So the main fill drops immediately, while a pale layer behind it waits briefly, then shrinks to catch up. This trailing strip is often called chip damage or a ghost bar.

![A graph of one hit: the main fill drops instantly from 90 to 50 percent, while the trail holds at 90 for half a second and then slides down. Three bar snapshots show the same moments.](../assets/03-ui-ux-hud/health-bar.svg)

**Agent Spec:** `fill = hp/max` set instantly · `trail`: hold `300-800 ms`, then ease to fill over `200-500 ms`; new damage restarts hold · on heal, trail = fill · draw back, trail, fill · low health `< 25 %`: add icon or pattern, not colour only · segments for discrete hits · pair with [Hit Flash](02-game-feel-juice.md#hit-flash), [Easing](02-game-feel-juice.md#easing).

## Cooldown Indicators
> A shade that sweeps off an ability icon shows how long until it can be used again.

A cooldown is the waiting time before an ability works again. A radial wipe, like a clock hand, shows progress at a glance without reading. Add a number when the wait is long enough that players plan around it, and give a small flash of the border or a sound when the ability is ready.

![An ability icon at four moments of a 6 second cooldown: fully shaded with 6 seconds left, 60 percent shaded with 4, 20 percent shaded with 2, and clear with a ready ring.](../assets/03-ui-ux-hud/cooldown.svg)

**Agent Spec:** `f = remaining/duration` · shaded sector angle `= 360° * f`, clockwise edge from 12 o'clock · label `ceil(remaining)` s; tenths under `1 s` · ready: ring pulse `200 ms` once + sound · use game time so pause freezes it · press while cooling: shake or deny sound, optionally buffer ([Input Buffering](02-game-feel-juice.md#input-buffering)).

## Damage Numbers
> Numbers that pop out of a target and float away to show how much each hit did.

Floating numbers make invisible maths visible: players can tell a strong weapon from a weak one, or notice a critical hit, a rare extra-strong strike. Make criticals larger and add a mark such as "!", not only a new colour. Many hits per second can bury the screen, so combine them or let players switch numbers off.

![An enemy with rising numbers: small faded 12 and 14 higher up, a new small 11 near the body, and a large 48 with an exclamation mark for a critical hit.](../assets/03-ui-ux-hud/damage-numbers.svg)

**Agent Spec:** spawn at hit point, x jitter `±20 px` at 1080p · rise `40-80 px`, life `600-1000 ms`, fade last `30 %` · crit: scale `1.5×`, pop, `!` · pool instances ([Object Pooling](14-performance-budgets.md#object-pooling)) · merge hits on one target within `200 ms` · 3D: project world point each frame, constant screen size · offer off toggle.

## Objective Markers
> An icon over the goal, or an arrow at the screen edge when the goal is out of view.

A marker answers "where do I go?". When the target is visible, the icon sits over it, often with a distance. When it is off screen or behind the camera, the icon slides along the screen edge and points the way. The same trick shows where damage or a loud sound came from.

![A game view with a diamond marker reading 40 metres over a door, and a second marker held at the right edge of an inset frame with an arrow pointing off screen.](../assets/03-ui-ux-hud/objective-markers.svg)

**Agent Spec:** to camera space `(x right, y up, z forward)` · on screen if `z>0` and projection inside inset rect · else `d = normalise(x, y)` (if both ≈0, use down), `s = min(hw/|dx|, hh/|dy|)`, `pos = centre + d*s`, rotate arrow to `d` (negate y if screen y points down) · inset `5-8 %` · never flip projected points from behind · 2D: skip the z test.

## Minimap and Compass
> A small overhead map, or a direction strip, that shows where things are around you.

A minimap is a tiny map centred on the player. It can stay north-up, which builds a mental picture of the world, or turn with the player (heading-up), so up always means ahead. A compass strip is cheaper on space: it shows only direction, sliding left and right as you turn.

![The player faces east with a goal to the south-east. The north-up map shows the arrow pointing right and the goal lower right. The heading-up map shows the arrow pointing up and the goal upper right. A compass strip shows the goal right of centre.](../assets/03-ui-ux-hud/minimap-compass.svg)

**Agent Spec:** bearing clockwise from north; `rel = bearing - heading` · heading-up blip: `(sin rel, -cos rel)*dist*scale`; north-up: use `bearing` · beyond radius: clamp to rim · compass: `off = wrap(rel, ±180°)`, `x = cx + off/(span/2)*half_width`, span `90-180°` · offer both modes and a text list of places [10].

## Radial Menus
> Options arranged in a circle, chosen by pushing a stick or mouse in their direction.

A radial menu, or weapon wheel, makes every option the same short distance away. After some practice players pick by direction alone without looking. Each extra slice gets thinner and harder to hit: a study of pen and mouse marking menus found errors stayed below 10% up to eight items, two levels deep [18].

![An eight-slice wheel. The stick points up and right, highlighting that slice, and a small central circle marks the dead zone where nothing is selected.](../assets/03-ui-ux-hud/radial-menu.svg)

**Agent Spec:** `θ = atan2(x, y_up)` in `0..360°`; `i = floor(((θ + 180/N) mod 360) / (360/N))` · `N ≤ 8` · deadzone `0.25-0.4` · keep last highlight when stick recentres on release · confirm on button release · slow game to `0.2-0.4×` in single player · mouse: use vector from centre · fixed slot positions for memory.

## Inventory Grids
> Items shown as slots in rows and columns, so players can see, compare and move them.

A grid fits many items on one screen and lets each keep a stable place. Some games give items different sizes, turning packing into a puzzle. Show stack counts for identical items, mark the focused slot clearly, and offer sorting or category tabs once the collection grows, so nothing gets lost.

![A grid 6 wide and 4 high holding a tall sword, a 2 by 2 shield, a stack of 12 potions and a focused gem slot whose index is calculated as row 1 times 6 plus column 4 equals 10.](../assets/03-ui-ux-hud/inventory-grid.svg)

**Agent Spec:** `index = row*cols + col` (0-based) · item: `{id, qty, w, h, origin}`; occupancy array rejects overlaps · add: fill matching stacks, then first free fit · controller: pick up, move, place, cancel · drag needs a click-click alternative · offer sort, filter, search [10] · 3D items: render icons once, cache.

## Tooltips
> A small pop-up with extra detail about the thing you are pointing at.

Tooltips keep screens tidy by hiding detail until asked, such as an item's stats. They suit extra information only: anything needed to play should be visible already [19]. Show them for gamepad and keyboard focus as well as mouse hover. Microsoft advises against relying on them on TV screens [2].

![A focused sword slot with a tooltip card beside it showing the name, attack 25 with a plus 5 up arrow compared with the equipped weapon, and a short note.](../assets/03-ui-ux-hud/tooltip.svg)

**Agent Spec:** open on hover or focus after `300-500 ms`, instant when moving between items · touch: long press `500 ms` · place beside target, flip to stay in safe area, never cover it · compare deltas with sign and arrow, not colour only · essential info stays visible without it [19] · dismiss on Back.

## Dialogue UI
> The box, names, portraits and choices used to show a conversation.

Players need to know who is speaking, what was said and how to continue. Text often appears letter by letter (a typewriter effect), but fast readers should be able to show the whole line at once. Never advance important lines on a timer alone [11], and keep a history so a missed line can be read again.

![A dialogue box with a portrait and the name Mara, a half-revealed line, a continue triangle, and Log and Skip buttons above.](../assets/03-ui-ux-hud/dialogue.svg)

**Agent Spec:** `visible_chars = floor(t * cps)`, `cps: 30-60`, instant option · first press completes the line, second advances · lay out the full line before revealing to stop word jumps · choices: focusable list, no default on a consequential one · backlog · voiced lines: see [Subtitles and Captions](13-accessibility-comfort.md#subtitles-and-captions) · pair with [Sound Variation](04-audio-sound-design.md#sound-variation) for blips.

## Localisation-Ready Layout
> Build UI that still fits when the words are translated into longer or right-to-left languages.

Localisation means adapting a game to other languages and regions. Translated text is often longer, especially short labels: the W3C shows "views" becoming "visualizzazioni" in Italian, three times as long [20]. Let boxes grow or wrap, keep words out of pictures [6], and mirror layouts for languages written right to left, such as Arabic.

![The same button in two layouts. A fixed-width button fits Settings but the German word Einstellungen spills over its edges. A flexible button widens to hold it.](../assets/03-ui-ux-hud/localisation.svg)

**Agent Spec:** strings by key, never concatenated sentences · reserve growth: IBM averages via W3C give totals of `200-300 %` of English length for ≤10 chars, `130 %` above 70 [20] · auto-size containers, wrap, min font floor · pseudolocalise in tests (`+40 %` padding, accents) · RTL: mirror layout, keep media controls and numbers correct · font fallback for CJK.

## References

1. [Fagerholt and Lorentzon, *Beyond the HUD* (Chalmers thesis, 2009)](https://publications.lib.chalmers.se/records/fulltext/111921.pdf)
2. [Microsoft Learn, *Designing for Xbox and TV*](https://learn.microsoft.com/en-us/windows/apps/design/devices/designing-for-tv)
3. [Android Developers, *TV layouts*](https://developer.android.com/design/ui/tv/guides/styles/layouts)
4. [Apple Human Interface Guidelines, *Layout*](https://developer.apple.com/design/human-interface-guidelines/layout)
5. [Unity UI API, *CanvasScaler*](https://docs.unity3d.com/Packages/com.unity.ugui@2.0/api/UnityEngine.UI.CanvasScaler.html)
6. [Xbox Accessibility Guideline 102, *Contrast*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-102-contrast)
7. [Xbox Accessibility Guideline 101, *Text display*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display)
8. [W3C, *Web Content Accessibility Guidelines 2.2*](https://www.w3.org/TR/WCAG22/)
9. [Nielsen Norman Group, *Response Times: The 3 Important Limits*](https://www.nngroup.com/articles/response-times-3-important-limits/)
10. [Xbox Accessibility Guideline 112, *UI navigation*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-112-ui-navigation)
11. [Game Accessibility Guidelines, full list](https://gameaccessibilityguidelines.com/full-list/)
12. [Nielsen Norman Group, *Confirmation Dialogs*](https://www.nngroup.com/articles/confirmation-dialog/)
13. [Steamworks, *Steam Input gamepad emulation best practices*](https://partner.steamgames.com/doc/features/steam_controller/steam_input_gamepad_emulation_bestpractices)
14. [Apple Human Interface Guidelines, *Game controls*](https://developer.apple.com/design/human-interface-guidelines/game-controls)
15. [Android Developers, *Make apps more accessible*](https://developer.android.com/guide/topics/ui/accessibility/apps)
16. [W3C, *Understanding Target Size (Minimum)*](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
17. [Xbox Accessibility Guideline 107, *Input*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-107-input)
18. [Kurtenbach and Buxton, *The Limits of Expert Performance Using Hierarchic Marking Menus* (1993)](https://research.autodesk.com/app/uploads/2023/03/the-limits-of-expert.pdf_recyw5wL6ekPqcE4Q.pdf)
19. [Nielsen Norman Group, *Tooltip Guidelines*](https://www.nngroup.com/articles/tooltip-guidelines/)
20. [W3C, *Text size in translation*](https://www.w3.org/International/articles/article-text-size)
