# Accessibility & Player Comfort

Accessibility means removing barriers so more people can play, whatever their sight, hearing, movement, memory or comfort needs. Most of these options help everyone at some time. The guidelines cited here are good practice, not law, and testing with disabled players matters more than any checklist. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Input Remapping
> Let players choose which button, key or gesture performs each action.

A layout that is comfortable for one person can be impossible for someone using one hand or an adapted controller. Remapping lets them move any action to any input. It also means updating every on-screen prompt to match. Remapping helps with reach, but not with speed or long holds, which need their own options [1].

```mermaid
flowchart TD
  A[Choose an action] --> B[Wait for new input]
  B --> C{Input already used?}
  C -->|No| D[Save binding]
  C -->|Yes| E[Show conflict]
  E -->|Swap| D
  E -->|Cancel| F[Keep old binding]
  D --> G[Update all prompts]
```

**Agent Spec:** data: `action → [bindings]`, never raw keys in game code · remap all controls, invert X and Y per stick [1] · sensitivity range at least `±50 %` of default [1] · reserved cancel input, reset to default, persist per profile · prompts follow bindings [1] ([Input Glyph Switching](03-ui-ux-hud.md#input-glyph-switching)) · avoid: swap-only presets.

## Hold, Toggle and Repeat
> Offer other ways to do actions that need long holding or rapid tapping.

Holding a trigger for a whole race, or hammering a button to open a door, can hurt or be impossible. A toggle turns the action on with one press and off with the next. Auto-repeat or a single press can replace mashing. A quick-time event, a sudden timed button prompt, should be skippable or slowed [1].

![Three timelines for sprinting or opening: hold keeps the button down for the whole action; toggle presses once to start and once to stop; mashing many taps is replaced by one press.](../assets/13-accessibility-comfort/hold-toggle.svg)

**Agent Spec:** per action `mode: hold | toggle | auto` · toggle clears on death, menu or pause · mash: replace with hold or single press; QTE: extend window `2-3×`, or skip [1] · avoid required simultaneous presses [1] · optional repeat filter: ignore re-presses within `500 ms` [13] · persist settings.

## Subtitles and Captions
> Subtitles show spoken words; captions also describe important sounds and who is speaking.

People who are deaf or hard of hearing need them, and so do players in noisy rooms. Name the speaker, show which side an off-screen sound comes from, and add a backing box so text stays readable. Keep lines short: at most 40 characters, two lines at a time [2]. Offer them before the first cutscene plays [2].

![A game scene with a two line caption on a dark box. The first line names the speaker Mara; the second reads door creaks in brackets with a left arrow showing its direction.](../assets/13-accessibility-comfort/subtitles.svg)

**Agent Spec:** `≤ 40 chars/line`, `≤ 2 lines` (3 rare) [2][3] · size: at least `46 px` at 1080p recommended [3]; scalable to `200 %` [2] · background opacity `0-100 %` [2] · speaker name on change [2] · duration `max(1.5 s, chars/15)` · separate toggles: dialogue, ambient lines, sound captions · see [Dialogue UI](03-ui-ux-hud.md#dialogue-ui).

## Colour Independence
> Never let colour be the only way to tell two things apart.

Many people find some colour pairs hard to separate, red and green most often. If allies are green dots and enemies red dots, they can look nearly alike. Add a second cue such as shape, pattern, icon or text [4]. Letting players pick key colours also helps. A screen filter alone does not fix a design that relies on hue.

![Ally and enemy markers shown in normal colour and in a simulated red-green deficiency. Plain dots become hard to tell apart in the simulation. Circles for allies and triangles for enemies, with labels, stay distinct in both.](../assets/13-accessibility-comfort/colour-independence.svg)

**Agent Spec:** every colour-coded state gets `shape | pattern | icon | text` [4] · player-selectable colours for key categories [4] · also vary lightness · check: grayscale screenshot and a CVD simulation [14] · simulations do not replace testing with affected players · pair with [Value Contrast and Silhouette](01-visuals-lighting-shaders.md#value-contrast-and-silhouette).

## Text Scaling
> Let players enlarge text, and make the layout grow to fit it.

Text that looks fine at a desk may be unreadable from a sofa or on a small phone. A size setting fixes this only if boxes, lists and icons adapt too. Xbox guidance asks for text that can grow to twice the minimum size without losing anything, and for at least one sans-serif font, one without small end strokes [5].

![A quest panel at 100 percent and at 200 percent text size. At 200 percent the words wrap onto more lines and the panel grows taller. The last word is below the visible area and is reached by scrolling up and down only.](../assets/13-accessibility-comfort/text-scaling.svg)

**Agent Spec:** `ui_text_scale: 100-200 %` [5] · defaults at 1080p: `≥ 26 px` console, `≥ 18 px` PC [5] · glyphs scale with text [5] · reflow; scroll in one direction only [5] · never bake text into images · live preview · pair with [Localisation-Ready Layout](03-ui-ux-hud.md#localisation-ready-layout), [Contrast and Legibility](03-ui-ux-hud.md#contrast-and-legibility).

## Photosensitivity
> Avoid rapid or large flashes and high-contrast patterns that can trigger seizures.

Some people have seizures or migraines triggered by flashing light, saturated red flashes or bold stripes, sometimes with no earlier warning. A warning screen does not make content safe, so remove the trigger [7]. Web guidance limits flashing to three per second unless it is small or faint [6]. An option to reduce flashes is a useful extra, not a substitute.

![A static chart of flash rate against screen area. The zone above about three flashes per second and above about 20 percent of the screen is hatched and marked as risk. Nothing flashes.](../assets/13-accessibility-comfort/photosensitivity.svg)

**Agent Spec:** design limit `≤ 3 flashes/s` [6][7] · Xbox test: risk when `> ~3/s` over `~20 %+` of screen; flash = `≥ 10 %` luminance change, darker side `< 0.8`; also saturated red and large stripes [7] · global flash limiter across all effects · check captured video with an analyser · pair with [Hit Flash](02-game-feel-juice.md#hit-flash).

## Motion Comfort
> Let players reduce camera movement that can cause nausea.

When the picture moves but the body does not, some players feel sick. Common causes are camera shake, head bob (the view bouncing with each step), motion blur, weapon sway and a narrow field of view, the angle the camera can see. Offer a control for each [8]. A suggested default view angle is about 60° for TV and 90° for monitors [9].

![Two camera view cones, a narrow 60 degrees and a wider 90 degrees, above sliders for camera shake, head bob and motion blur, each able to go to zero.](../assets/13-accessibility-comfort/motion-comfort.svg)

**Agent Spec:** sliders `0-100 %`: shake, bob, blur, sway [8] · FOV slider e.g. `60-110°`, state horizontal or vertical · disable auto-centre [8] · "reduce motion" preset also calms UI animation · 2D: shake, parallax, zoom · pair with [Screen Shake](02-game-feel-juice.md#screen-shake), [Field of View](06-camera.md#field-of-view).

## Difficulty and Assist Options
> Let players adjust specific challenges, such as aim, timing or damage, to suit themselves.

A single Easy, Normal, Hard switch changes everything at once. Someone may want hard puzzles but help with fast reactions. Separate assists solve that: aim help, slower game speed, less damage taken, or skipping a section. Let players change them at any time without losing progress, and describe them without mocking anyone [10].

![An assist menu with separate sliders for game speed, damage taken and aim help, a switch for skipping puzzles, and a note that changes keep progress.](../assets/13-accessibility-comfort/assists.svg)

**Agent Spec:** `4+` presets plus per-mechanic overrides [10] · e.g. `game_speed 50-100 %`, `damage_taken 0-100 %`, `aim_assist 0-100 %`, timing window `1-3×` · change anytime, keep progress; manual and auto save [10] · offline play pausable, including cutscenes [10] · pair with [Dynamic Difficulty](12-game-design-progression.md#dynamic-difficulty).

## Multi-Channel Cues
> Send important information through more than one sense.

If an attack from behind is announced only by a sound, a deaf player never gets the warning; if only by a small flash of colour, a blind or distracted player may miss it. Combine sight, sound and vibration (haptics) for anything that matters [4]. Vibration should not be the only channel, since not every device has it and players may turn it off [4].

![An enemy behind the player is announced three ways: an arrow and icon at the screen edge, a directional sound from a speaker, and vibration lines on the left side of a gamepad.](../assets/13-accessibility-comfort/multi-channel.svg)

**Agent Spec:** event → `{visual(icon + direction), audio(spatial, distinct), haptic}`; critical needs `≥ 2` senses [4] · haptics never alone [4] · each channel has its own toggle and intensity · pair with [Haptics](02-game-feel-juice.md#haptics), [Panning and Spatialisation](04-audio-sound-design.md#panning-and-spatialisation), [Objective Markers](03-ui-ux-hud.md#objective-markers).

## Screen Narration
> Read menus and important information aloud for players who cannot read the screen.

Narration, often called a screen reader or text-to-speech, speaks whatever is focused. A useful announcement gives the name, the type of control, its value and its position, such as "Music volume, slider, 60 percent, 2 of 4" [11]. When focus moves, stop the old sentence and start the new one, so fast players are not kept waiting [11].

![A settings list with Music volume focused at 60 percent, and a speech bubble reading its name, slider, value and position 2 of 4.](../assets/13-accessibility-comfort/screen-narration.svg)

**Agent Spec:** string order: `name, role, value/state, position, hint` [11] · interrupt on focus change; cancel and repeat keys [11] · adjustable rate and pitch [11] · countdowns re-read every `7-10 s` [11] · use platform speech APIs where possible · label icon buttons; skip decoration · needs [Focus Navigation](03-ui-ux-hud.md#focus-navigation).

## First-Launch Setup
> Offer the key accessibility settings before the game starts, not buried in menus.

A player who cannot read the small default text may never find the menu that enlarges it. On first launch, read the system's own settings where possible, then offer a short screen for text size, subtitles, narration and motion before any cutscene. Everything there stays available later in settings [12].

```mermaid
flowchart TD
  A[First launch] --> B[Read system settings]
  B --> C[Narrate setup screen if needed]
  C --> D[Player adjusts or skips]
  D --> E[Save choices]
  E --> F[Intro and main menu]
```

**Agent Spec:** order: load platform prefs → apply → show setup (text size, subtitles, narration, motion, controls) → save `setup_done` · fully operable with digital input and narration [12] · skippable, one screen · no timed or flashing content before it · pair with [Menu Flow](03-ui-ux-hud.md#menu-flow).

## Audio Options
> Separate volume controls let players keep what they need and lower what gets in the way.

Some players struggle to hear speech over music; others find certain sounds painful. Give separate sliders for music, effects and speech, and a mono switch that sends the same mix to both ears, so someone deaf in one ear loses nothing [13]. Show the value of each slider and apply changes immediately so players can judge them.

![Sliders for master, music, effects and voice volume, and a mono switch showing left and right channels merged into both ears.](../assets/13-accessibility-comfort/audio-options.svg)

**Agent Spec:** buses `master, music, sfx, voice, ui` `0-100 %` [13] · perceptual curve e.g. `gain = slider²` · mono: `L = R = (L+R)/2` [13] · never carry information by stereo alone · optional dynamic range "night" mode · pair with [Buses and Mixing](04-audio-sound-design.md#buses-and-mixing), [Ducking](04-audio-sound-design.md#ducking).

## References

1. [Xbox Accessibility Guideline 107, *Input*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-107-input)
2. [Xbox Accessibility Guideline 104, *Subtitles and captions*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-104-subtitles-captions)
3. [Game Accessibility Guidelines, *Present subtitles in a clear, easy to read way*](https://gameaccessibilityguidelines.com/if-any-subtitles-captions-are-used-present-them-in-a-clear-easy-to-read-way/)
4. [Xbox Accessibility Guideline 103, *Additional channels for visual and audio cues*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-103-additional-cues)
5. [Xbox Accessibility Guideline 101, *Text display*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display)
6. [W3C, *Understanding Three Flashes or Below Threshold*](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)
7. [Xbox Accessibility Guideline 118, *Photosensitivity*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-118-photosensitivity)
8. [Xbox Accessibility Guideline 117, *Visual distractions and motion*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-117-visual-distractions-motion)
9. [Game Accessibility Guidelines, *Set an appropriate default field of view*](https://gameaccessibilityguidelines.com/if-the-game-uses-field-of-view-3d-engine-only-set-an-appropriate-default-for-the-expected-viewing-environment/)
10. [Xbox Accessibility Guideline 108, *Difficulty options*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-108-difficulty-options)
11. [Xbox Accessibility Guideline 106, *Screen narration*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-106-screen-narration)
12. [Xbox Accessibility Guideline 112, *UI navigation*](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-112-ui-navigation)
13. [Game Accessibility Guidelines, full list](https://gameaccessibilityguidelines.com/full-list/)
14. [Machado, Oliveira and Fernandes, *A Physiologically-based Model for Simulation of Color Vision Deficiency*](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html)
