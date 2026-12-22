# Audio & Sound Design

How game sounds are built, placed in a world, mixed and kept under control while the game is running. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Sound Layering
> Build one game sound from several parts: a sharp start, a main body and a fading tail.

A single recording rarely does everything. Designers stack a transient (the short click or crack that marks the moment), a body (the part that says what it is) and a tail (the ring or debris afterwards). A punch might be a snap, a low thud and a soft cloth rustle. Each layer can be swapped or varied on its own.

![Four waveforms on one timeline: a very short sharp transient, a lower body that lasts longer, a long quiet noisy tail, and their sum, which is the sound the player hears.](../assets/04-audio-sound-design/sound-layering.svg)

**Agent Spec:** layers on one trigger: `transient: 0-50 ms`, `body: 50-300 ms`, `tail: 0.2-3 s` · align starts within `5 ms` · vary each layer separately ([Sound Variation](#sound-variation)) · choose the tail by room or surface · give layers different frequency ranges ([masking](#filters-and-frequency-masking)) · avoid: summing several full-level layers into clipping (level above the digital maximum).

## ADSR Envelope
> Four settings that shape how a note's loudness changes from press to release.

An envelope is a curve applied to volume over time. Attack is how long it takes to reach full level, decay how long it takes to fall to the holding level, sustain the level held while the note is on, and release how long it takes to fade after it ends. A plucked string has a fast attack and no sustain; a pad swells slowly.

![A loudness curve that rises during attack, falls during decay to a flat sustain level while the key is held, then fades during release after the key is let go.](../assets/04-audio-sound-design/adsr-envelope.svg)

**Agent Spec:** `attack: 1-10 ms` blips, `0.5-3 s` pads · `decay: 20-500 ms` · `sustain: 0-1` (a level, not a time) · `release: 5 ms-4 s` · on note-on ramp `0→1→sustain`; on note-off ramp from the **current** value to 0 · keep fades at least `3 ms` to avoid clicks · the same envelope can drive filter cutoff or pitch.

## Sound Variation
> Change the take, pitch and volume each time, so a repeated sound does not feel like a machine.

The ear notices an identical footstep very quickly. Record a few takes, pick among them without immediate repeats, and nudge pitch and volume a little each time. Round-robin means stepping through the takes in turn; a shuffle bag plays them all in random order before reshuffling.

![Top: six identical sound bursts in a row. Bottom: six bursts that differ in take number, height and wave spacing, standing for different volume and pitch.](../assets/04-audio-sound-design/sound-variation.svg)

**Agent Spec:** `takes: 3-8` · shuffle bag; on refill, first pick ≠ previous · `rate = 2^(semitones/12)`, `semitones: ±0.5-2` · `gain = 10^(dB/20)`, `dB: ±1-3` · changing playback rate also changes length · footsteps: one set per surface material · use less pitch spread on voices and music · avoid: plain random, which often repeats a take.

## Distance Attenuation
> Make sounds quieter as they get further from the listener, using a chosen curve.

The listener is the virtual ear, usually on the camera or the player. A reference distance marks where the sound plays at full level, and a curve turns extra distance into less volume. The inverse curve behaves much like real sound in open air; designers often prefer a custom curve that fades fully to silence at a set range.

![Volume against distance for three curves with reference distance 1: linear falls in a straight line to silence at 20, inverse drops fast then keeps a long quiet tail, and exponential with rolloff 1.5 drops fastest.](../assets/04-audio-sound-design/distance-attenuation.svg)

**Agent Spec:** `ref: full-volume radius`, `max`, `k = rolloff` · inverse: `g = ref/(ref + k·(max(d,ref)-ref))`; linear: `g = 1 - k·(clamp(d,ref,max)-ref)/(max-ref)`; exponential: `g = (max(d,ref)/ref)^-k` [1] · linear with `k = 1` is silent at `max`; inverse keeps fading beyond it [1] · stop or virtualize inaudible sounds ([Voice Limiting](#voice-limiting)) · 2D: measure in screen units from the screen centre or player.

## Panning and Spatialisation
> Place a sound to the left, right, front or behind so players can hear where it is.

Panning shares a sound between left and right speakers. Full 3D spatialisation goes further for headphones by using an HRTF (head-related transfer function), a filter that copies how your head and ears change sound from each direction. Your brain relies on tiny differences in arrival time and loudness between the ears [2].

![Left: a top-down head with a source on the right; the path to the far ear is longer. Right: equal-power gain curves, where the left gain falls and the right gain rises while their combined power stays level.](../assets/04-audio-sound-design/panning-and-spatialisation.svg)

**Agent Spec:** equal-power: `x = (pan+1)/2`; `L = cos(x·π/2)`, `R = sin(x·π/2)` [1] · 2D: `pan = clamp(dx/half_screen_width, -1, 1)`, scale by `0.6-0.8` · 3D: HRTF for headphones, speaker panning otherwise [1] · max ear delay about `626 µs` [2] · doppler pitch ratio `(c + v_listener)/(c - v_source)`, speeds toward each other, `c = 343 m/s` [3] · offer mono output [4].

## Occlusion and Obstruction
> Muffle sounds when walls or objects stand between the source and the listener.

Occlusion means the source is sealed off, as behind a closed door: both the direct sound and its echoes arrive dull and quiet. Obstruction means something is only in the straight line, such as a pillar: the direct sound is dulled but echoes still travel round it. Cutting high frequencies matters more than cutting volume.

![Left, occlusion: a full wall separates source and listener, and both the direct path and the echo path are blocked. Right, obstruction: a small pillar blocks the direct path while an echo bounces around it freely.](../assets/04-audio-sound-design/occlusion-and-obstruction.svg)

**Agent Spec:** raycast listener→source every `100-200 ms` · blocked: apply a low-pass and a volume cut [5]; cutoff `500-2000 Hz`, gain `-6 to -12 dB` · occlusion also reduces the reverb send; obstruction does not · partial: cast `3-5` rays, scale by blocked fraction · smooth over `100-300 ms` · 2D: test tile or polygon walls · avoid: hard on/off switching and raycasting every voice every frame.

## Reverb Zones
> Give each area its own echo, so a cave sounds unlike a small room.

Reverb is the mass of reflections that follow a sound in an enclosed space. A zone is a region of the level with its own reverb settings. When the listener or a source walks in, sounds are sent to that effect. Decay time, how long the echoes take to die away, does most of the work of suggesting size.

![A level map with a small room and a large cave joined by a doorway, each with its echo pattern underneath: the room's reflections die quickly and the cave's last far longer.](../assets/04-audio-sound-design/reverb-zones.svg)

**Agent Spec:** share one reverb per zone on an aux bus (side bus for effects); each voice sends `wet: 0-1` · `decay: room 0.3-0.8 s, hall 1.5-3 s, cave 3-6 s`, `pre_delay: 0-50 ms` · crossfade sends over `0.5-1.5 s` at doorways · convolution (recorded room response) is realistic but costly; algorithmic is cheap and adjustable · avoid: one reverb instance per sound, and reverb on UI sounds.

## Buses and Mixing
> Group sounds into channels such as music, effects and voice, then control each group together.

A bus is a shared path: every sound routed into it gets the bus volume and effects. Buses flow into a master bus that feeds the speakers. This is how a settings menu can turn music down without touching footsteps, and how a pause menu can mute the world but keep button clicks. Separate sliders also help accessibility [4].

![A mixer with faders for music, effects and voice feeding a master fader. Each fader shows its decibel setting; music at minus 6 and master at minus 3 combine to minus 9.](../assets/04-audio-sound-design/buses-and-mixing.svg)

**Agent Spec:** `master ← {music, sfx, voice, ui, ambience}` · dB values add along the path; `gain = 10^(dB/20)` · slider `0-1` → `gain = slider²` (mute at 0) · user volume multiplies over gameplay mix changes, never overwrite it · store sliders in settings ([Audio Options](13-accessibility-comfort.md#audio-options)) · mix snapshots [6]: saved bus values blended over `0.2-2 s`.

## Ducking
> Automatically turn one group of sounds down while something more important plays.

When a character speaks, the music dips so the words are clear, then swells back. Audio tools often call this sidechaining: the level of one signal controls the volume of another. Small, smooth dips go unnoticed, while large fast ones sound like the volume is pumping.

![Two level lanes. A voice line appears in the upper lane; in the lower lane the music falls quickly when the line starts, stays low, and recovers slowly after it ends.](../assets/04-audio-sound-design/ducking.svg)

**Agent Spec:** trigger by event (`voice_start/voice_end`) or by sidechain level above `-40 dB` · `duck: -3 to -12 dB`, `attack: 20-150 ms`, `release: 250-1000 ms` · hold `200 ms` so gaps between words do not pump · count active triggers; release at 0 · priority order: voice > critical cues > SFX > music > ambience · carving only `1-4 kHz` from music often beats lowering all of it.

## Loudness and Headroom
> Aim for a consistent average loudness, and leave space below the maximum so peaks do not distort.

Peak level is the highest instant; loudness is how loud something feels on average, measured in LUFS (also written LKFS, the same unit) [7]. Headroom is the gap left below digital full scale. Two files with the same peak can sound very different. Sony asks for about -24 LKFS on home consoles and -18 on portables [7]; broadcast uses -23 LUFS [8], which is not a game rule.

![Two waveforms touching the same peak ceiling: a spiky one that sounds quiet and a dense one that sounds much louder, with the unused space above the ceiling marked as headroom.](../assets/04-audio-sound-design/loudness-and-headroom.svg)

**Agent Spec:** integrated loudness: home `-24 ±2 LKFS`, portable `-18 ±2 LKFS`, `true_peak ≤ -1 dBTP` [7] · measure ≥ `30 min` of representative play, whole mix [7] · true peak estimates peaks between samples · `-6 dB` halves amplitude but does not sound half as loud · author assets with headroom; normalise the mix by loudness, not peak · check the current target for your platform.

## Compression and Limiting
> Automatically reduce the loudest moments so the mix stays steady and never clips.

A compressor turns down whatever goes above a set level, the threshold. The ratio sets how strongly: at 4:1, a sound 8 dB over comes out 2 dB over. A limiter is a compressor with a very high ratio, placed last as a safety net against many explosions adding up. Too much flattens all the excitement out of a game.

![Output level against input level. Below the threshold the line rises one for one; above it a 4 to 1 compressor rises gently and a limiter stays almost flat.](../assets/04-audio-sound-design/compression-and-limiting.svg)

**Agent Spec:** above threshold `T`: `out = T + (in - T)/ratio` (dB) · bus: `ratio 2-4`, `attack 5-30 ms`, `release 100-300 ms` · master limiter: ceiling `-1 dB` · detector smoothing uses separate attack and release · Web Audio's defaults (`T -24 dB`, `ratio 12`, `knee 30 dB`, `3 ms`, `250 ms`) are API defaults, not mix advice [1] · look-ahead adds latency [1].

## Filters and Frequency Masking
> Filters remove parts of the pitch range so that important sounds are not buried.

Masking happens when one sound hides another, most strongly when they occupy similar frequencies [9]. Turning the hidden one up starts a loudness race. A better fix is to make room: a low-pass filter keeps lows, a high-pass keeps highs, and an equaliser (EQ) raises or cuts chosen bands. A muffled low-pass also reads as underwater or low health.

![Two spectrum charts. First, a broad music hump covers a smaller warning sound at the same frequencies. Second, a dip is cut in the music there and the warning stands clear.](../assets/04-audio-sound-design/filters-and-frequency-masking.svg)

**Agent Spec:** give each category a main band: kick/impact `40-120 Hz`, body `150-500 Hz`, speech and cues `1-4 kHz`, sparkle `6-12 kHz` · high-pass non-bass sounds at `80-150 Hz` · carve music `-2 to -6 dB` under speech, `Q ≈ 1` · muffle state: sweep low-pass `20 kHz → 800 Hz` over `100-300 ms`, sweep on a logarithmic scale · avoid: boosting everything.

## Voice Limiting
> Cap how many sounds play at once, and decide which ones to drop or silence.

A voice is one sound currently playing. Fifty coins collected at once costs processing time and turns into noise. Engines therefore keep a limited number of real voices and may track the rest as virtual voices, which advance silently and become audible again if room appears [10]. Priority says what must never be lost; it is not volume.

```mermaid
flowchart TD
  A[Play request] --> B{"Under its own limit?"}
  B -->|No| S["Stop, virtualize or reject"]
  B -->|Yes| C{Free real voice?}
  C -->|Yes| P[Play]
  C -->|No| D{"Outranks weakest voice?"}
  D -->|Yes| V[Take its place]
  D -->|No| Q[Virtual or skipped]
```

**Agent Spec:** global example: `32 real / 512 tracked` (one engine's defaults) [11] · per event `max_instances: 2-8` · steal policy: oldest, furthest, quietest, virtualize, or none [10] · a cooldown between instances [12], `30-100 ms` for pickups and impacts · rank by `priority`, then audible volume [12] · loops: virtualize, do not stop · fade stolen voices over `5-20 ms`.

## Audio Events and Parameters
> Game code reports what happened; the audio data decides what you hear.

Instead of naming a sound file in code, the game fires an event such as "footstep" and passes parameters such as surface or speed. A sound designer can then change takes, layers and curves without a programmer. Middleware (separate audio tools such as FMOD or Wwise) is built this way [13]. Wwise's words for parameter types are switches (per object), states (global) and RTPCs (smooth numbers).

```mermaid
flowchart TD
  G["Game: footstep, surface=wood, speed=4"] --> E[Audio event]
  E --> P{Surface?}
  P -->|wood| W[Wood takes]
  P -->|stone| S[Stone takes]
  W --> M[Speed sets volume]
  S --> M
  M --> B[SFX bus]
```

**Agent Spec:** API: `post(event_id, object)`, `set_param(name, value, object|global)`, `stop(handle, fade_ms)` · events are instances, so two can play with different values [13] · kinds: labelled (material), continuous (rpm), global (combat) [6] · map continuous values through designer curves · smooth changes over `50-200 ms` · log missing events, never crash · avoid: file paths and volume numbers in gameplay code.

## Seamless Loops
> Repeat a sound with no click, gap or obvious restart.

Engines, rain and music beds play on repeat. If the end of the file does not meet the start smoothly, the speaker jumps and you hear a click. Matching the waveform at the join, or crossfading the end into the beginning, hides it. Some compressed formats, notably MP3, can add a short silence that leaves a gap.

![Top: the end of a wave jumps to a different height where the loop restarts, marked as a click. Bottom: the end meets the start at the same height and slope, so the join is invisible.](../assets/04-audio-sound-design/seamless-loops.svg)

**Agent Spec:** store exact `loop_start`, `loop_end` samples · match value **and** slope, or crossfade `10-500 ms` of the tail into the head ([Crossfades](05-interactive-generative-music.md#crossfades)) · reverb tails: render two passes and keep the second · author loops as PCM or Ogg Vorbis, not MP3 · loop length `≥ 10 s` for ambience · test by jumping to `loop_end - 2 s`.

## Ambient Beds and One-Shots
> A continuous background loop plus small sounds scattered at random makes a place feel alive.

The bed is the steady layer: wind, room hum, distant traffic. One-shots are short sounds that play once, such as a bird call or a drip. Scattering them in time and space hides the fact that the bed repeats. The same approach serves forests, caves and space stations.

![A timeline with a looping background bed drawn as repeating blocks and, above it, separate short sounds at irregular times and varied left and right positions.](../assets/04-audio-sound-design/ambient-beds-and-one-shots.svg)

**Agent Spec:** `bed: 30-90 s` seamless loop, or two loops of unrelated lengths · one-shots: `next = now + uniform(3, 15 s)`, random take, `pan/position` around listener, `±2 semitones`, `-12 to 0 dB` · pools per zone and time of day · crossfade beds over `2-5 s` between zones · start the bed at a random offset · avoid: metronomic timing and loud, recognisable one-shots.

## Synthesis and Retro SFX
> Make sounds from maths, using simple waves and noise instead of recordings.

An oscillator repeats a wave shape; its shape sets the tone colour through its harmonics (extra frequencies above the base note). Noise is random signal: white is equal at all frequencies, pink and brown lean towards the lows [14]. FM synthesis wobbles one oscillator's pitch with another, very fast, to make bells and metal [15]. Tools like sfxr turn these into coin, laser and jump sounds [16].

![Four waveforms, sine, square, sawtooth and triangle, each beside bars showing the strength of its harmonics: one bar for sine, odd bars for square, all bars for saw, faint odd bars for triangle.](../assets/04-audio-sound-design/synthesis-and-retro-sfx.svg)

**Agent Spec:** `sin(2πft)`; square `sign(sin)`; saw `2·frac(ft)-1` · noise slopes: white `0`, pink `-3`, brown `-6 dB/octave` [14] · FM: `sin(2π·fc·t + β·sin(2π·fm·t))`; non-integer `fm/fc` sounds metallic [15] · retro set: wave, envelope, pitch slide, vibrato, arpeggio, duty, filters [16] · jump = rising square; hit = decaying noise · avoid aliasing with band-limited oscillators.

## Diegetic and Non-Diegetic Sound
> Decide whether a sound exists inside the game world or is there only for the player.

Diegetic means belonging to the story world [17]: a radio in a room, which characters could hear. Non-diegetic sound is for the player alone, such as a film-style score or a menu click. The choice changes processing: world sounds get position and reverb, player-only sounds usually do not. Some blur the line deliberately, like a radio tune that swells into the soundtrack.

![A framed game world containing a character and a radio whose sound waves reach the character. Outside the frame, a score and a button click go only to the player.](../assets/04-audio-sound-design/diegetic-and-non-diegetic-sound.svg)

**Agent Spec:** tag every event `world` or `player` · `world`: 3D position, attenuation, occlusion, reverb send, pauses with the game · `player`: 2D, no reverb, keeps playing in pause if UI · transition source-to-score by crossfading spatial and 2D copies over `1-3 s`, sample-synced · critical warnings should also be visible ([Multi-Channel Cues](13-accessibility-comfort.md#multi-channel-cues)) · related: [Diegetic and Non-Diegetic UI](03-ui-ux-hud.md#diegetic-and-non-diegetic-ui).

## Audio Formats and Latency
> Choose how sounds are stored and loaded, trading memory and processor time against delay.

Uncompressed PCM is large but instant. ADPCM is about 3.5 times smaller and cheap to decode, which suits frequent effects; Vorbis or MP3 suit longer sounds and music [18]. Long tracks are streamed, read piece by piece from storage. Latency is the delay before you hear a request, partly set by the size of the audio buffer.

![Bars compare memory for one minute of stereo sound as PCM and as ADPCM, and bars show output buffer delay at 256, 512 and 1024 samples.](../assets/04-audio-sound-design/audio-formats-and-latency.svg)

**Agent Spec:** short and latency-critical: PCM or ADPCM, decoded in memory · long: compressed, streamed · `buffer_ms = samples/sample_rate·1000` (`256 @ 48 kHz = 5.3 ms`); common sizes `256/512/1024` [11] · decompressing Vorbis at load uses about `10×` the memory [18] · preload before first use · browsers: start audio after a user gesture [19] · avoid: Bluetooth assumptions in timing-critical play.

## References

1. [W3C, *Web Audio API*](https://webaudio.github.io/web-audio-api/)
2. [Wikipedia, *Sound localization*](https://en.wikipedia.org/wiki/Sound_localization)
3. [Wikipedia, *Doppler effect*](https://en.wikipedia.org/wiki/Doppler_effect)
4. [Xbox Accessibility Guideline 105: audio accessibility](https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-105-audio-accessibility)
5. [Unreal Engine docs, *Sound Attenuation*](https://dev.epicgames.com/documentation/unreal-engine/sound-attenuation-in-unreal-engine)
6. [FMOD Studio docs, *Glossary*](https://www.fmod.com/docs/2.03/studio/glossary.html)
7. [Sony ASWG-R001 v1.10, average loudness and peak levels (mirror)](https://gameaudiopodcast.com/ASWG-R001.pdf)
8. [EBU R 128, loudness normalisation](https://tech.ebu.ch/docs/r/r128.pdf)
9. [Wikipedia, *Auditory masking*](https://en.wikipedia.org/wiki/Auditory_masking)
10. [FMOD Studio docs, *Advanced Topics*: stealing and virtualization](https://www.fmod.com/docs/2.03/studio/advanced-topics.html)
11. [Unity docs, *Audio project settings*](https://docs.unity.com/en-us/engine/current/manual/unity-editor/editor-settings-reference/comp-manager-group/class-audio-manager)
12. [FMOD Studio docs, *Event Macros Drawer Reference*](https://www.fmod.com/docs/2.03/studio/event-macro-controls-reference.html)
13. [FMOD Studio docs, *FMOD Studio Concepts*](https://www.fmod.com/docs/2.03/studio/fmod-studio-concepts.html)
14. [Wikipedia, *Colors of noise*](https://en.wikipedia.org/wiki/Colors_of_noise)
15. [Wikipedia, *Frequency modulation synthesis*](https://en.wikipedia.org/wiki/Frequency_modulation_synthesis)
16. [sfxr.me, browser sound effect generator](https://sfxr.me/)
17. [Wikipedia, *Diegesis*](https://en.wikipedia.org/wiki/Diegesis)
18. [Unity docs, *Audio Clip import settings*](https://docs.unity.com/en-us/engine/current/manual/audio/reference/class-audio-clip)
19. [MDN, *Autoplay guide for media and Web Audio APIs*](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)
