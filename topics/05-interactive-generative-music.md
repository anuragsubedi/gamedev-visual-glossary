# Interactive & Generative Music

Music that follows the game, stays in time while it changes, and can be composed by rules as you play. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Beat, Bar and Quantisation
> Delay a musical change until the next beat or bar, so it lands in time.

A beat is the pulse you tap your foot to, and a bar is a fixed group of beats, often four. Tempo is beats per minute (BPM). If combat starts halfway through a bar and the drums begin at once, it sounds like a mistake. Quantising means holding the request until the next musical boundary.

![A timeline of two bars of four beats. A request arrives in the middle of bar one, and the change is carried out at the start of bar two.](../assets/05-interactive-generative-music/beat-bar-and-quantisation.svg)

**Agent Spec:** `beat_s = 60/bpm` · `bar_s = beats_per_bar·beat_s` (120 BPM, 4/4: `2 s`) · `sixteenth_s = beat_s/4` · `next = start + ceil((now - start)/len)·len`; if `next - now < 0.1 s`, add `len` · `len` = beat, bar or phrase · time from the audio clock, not frame time · keep `start` per tempo segment and reset it on tempo change · game feedback may stay instant; only music waits.

## Look-Ahead Scheduling
> A rough timer queues notes slightly early on the exact audio clock, so timing never wobbles.

Game frames and ordinary timers arrive late by varying amounts, and the ear hears that as sloppy rhythm. Audio systems have a separate, very steady clock and can start a sound at an exact future time. So wake often, and book every note due in the next short window [1].

![Two time lanes. Uneven timer wake-ups each look ahead over an overlapping window, and the notes inside are placed at exactly even times on the audio clock.](../assets/05-interactive-generative-music/look-ahead-scheduling.svg)

**Agent Spec:** every `25 ms` [1]: `while next_time < audio_now + 0.1 s: play_at(step, next_time); next_time += 60/bpm/4; step = (step+1) % 16` · a `100 ms` window is a starting point; longer survives stalls but reacts later [1] · queue visuals with the same times, offset by output latency [2] · after a suspend, skip missed steps, do not burst · avoid: playing notes directly from a frame update.

## Vertical Layering
> Play several music tracks in sync and fade them in or out to match the action.

Imagine drums, bass, pads and lead recorded separately but playing together. Exploring might use only pads; a fight adds drums and bass. Nothing restarts, so the change feels smooth. Unlike mix stems, these layers must sound good in many combinations, not only all at once [4].

![Four stacked music tracks on one timeline. An intensity line rises over time, and the pad, bass, drum and lead tracks switch on one after another as it climbs.](../assets/05-interactive-generative-music/vertical-layering.svg)

**Agent Spec:** start all layers in sync [4] on one audio-clock time, identical length and tempo · keep muted layers running · `intensity i: 0-1`; `gain_k = clamp((i - threshold_k)/0.15, 0, 1)` · thresholds e.g. `0, 0.3, 0.55, 0.8` · fade `0.5-4 s`, fade-in faster than fade-out · add hysteresis `0.05` · [quantise](#beat-bar-and-quantisation) percussive entries · avoid: stopping and restarting layers, which drifts.

## Horizontal Re-Sequencing
> Cut music into segments and choose which one plays next while the game runs.

Instead of one long track, the score becomes blocks such as explore, tension, combat and victory. At a marked exit point the system jumps to whichever block fits now [5], sometimes through a short bridge. It allows bigger changes of harmony and tempo than layering, but each join must be composed to work.

```mermaid
stateDiagram-v2
  [*] --> Explore
  Explore --> Tension: enemy seen
  Tension --> Explore: lost
  Tension --> Combat: attacked
  Combat --> Victory: won
  Victory --> Explore: ended
```

**Agent Spec:** segment: `{loop, bpm, bars, exit_points, pickup, tail}` · queue the target; switch at next allowed exit: beat, bar or cue marker [5], or immediately · start the pickup (intro notes) before the boundary and let the old tail ring over it · optional transition segment per `(from,to)` · hold a state `≥ 2 bars` to stop flapping · latest request wins · combine with [Vertical Layering](#vertical-layering).

## Stingers
> A short musical phrase played over the music to mark an event.

A stinger is a brief flourish for something notable: a secret found, a level up, a death. It sits on top of the current track, so the music carries on. To sound like part of the score it should start on a beat and use notes that suit the current chord.

![A looping music track with a short phrase laid on top. The event happens between beats and the phrase waits for the next beat line; the music underneath dips slightly.](../assets/05-interactive-generative-music/stingers.svg)

**Agent Spec:** `length: 0.5-4 s` · start at next beat or `1/8` note ([quantise](#beat-bar-and-quantisation)); if the wait exceeds `250-500 ms`, play an immediate non-musical cue first · pick a variant by current chord or key · duck music `-3 to -6 dB` · one at a time; drop or queue lower priority · cooldown `2-10 s` · authoring tools offer beat and bar quantisation [3].

## Crossfades
> Fade one sound out as another fades in, using curves that keep loudness even.

A straight-line (linear) fade suits two copies of closely matching audio. For unrelated material it sags in the middle, because their power adds, not their heights. An equal-power fade uses cosine and sine curves to hold the level steady. Pick by how similar the two signals are [6].

![Two plots. Linear fade curves give combined power that dips to half at the midpoint. Equal-power curves give combined power that stays flat.](../assets/05-interactive-generative-music/crossfades.svg)

**Agent Spec:** `t: 0→1` · equal-power: `a = cos(t·π/2)`, `b = sin(t·π/2)` for uncorrelated material · linear: `a = 1-t`, `b = t` for correlated material (synced stems, loop on itself) [6] · wrong choice: linear `-3 dB` dip, equal-power `+3 dB` bump at `t=0.5` · `music: 0.5-4 s`, `sfx/loop joins: 10-100 ms` · schedule on the audio clock · a new fade starts from current gains.

## MIDI
> A standard set of messages that describe notes and controls, not recorded sound.

MIDI says things like "start note 60 this hard" or "move this knob". A synthesiser or sampler turns that into audio, so the same data can sound like a piano or a bass. Because it is just numbers, a game can transpose, slow down or rewrite it while playing.

![A piano roll showing notes as bars placed by pitch and time, with a row of vertical lines below showing how hard each note was struck.](../assets/05-interactive-generative-music/midi.svg)

**Agent Spec:** `note 0-127`, `velocity 1-127`, `16 channels`, drums on channel `10` (General MIDI) [7] · note-on velocity `0` means note-off · `f = 440·2^((n-69)/12)`; `n = 69 + 12·log2(f/440)` [9] · clock: `24 pulses per quarter note` [8] · files store delta times in ticks: `s = ticks/ppq·60/bpm` · track held notes; send note-off on stop to avoid stuck notes · map velocity to gain and brightness.

## Scales and Chords for Code
> Store a scale as semitone steps, then pick notes by number so random choices stay in key.

A semitone is the step between neighbouring piano keys, and an octave is 12 of them. A scale is a chosen subset, written as distances from a root note. A chord takes several scale notes together. If code picks only from the list, even random melodies fit the key.

![A two-octave keyboard with the five notes of C minor pentatonic marked and numbered as scale degrees, which repeat in the second octave.](../assets/05-interactive-generative-music/scales-and-chords-for-code.svg)

**Agent Spec:** major `[0,2,4,5,7,9,11]` · minor `[0,2,3,5,7,8,10]` · dorian `[0,2,3,5,7,9,10]` · minor pentatonic `[0,3,5,7,10]` · `midi(d) = root + 12·floor(d/len) + scale[mod(d,len)]` (true modulo) · seven-note triad: degrees `d, d+2, d+4` · chords: maj `[0,4,7]`, min `[0,3,7]`, m7 `[0,3,7,10]`, sus2 `[0,2,7]` · to [frequency](#midi); keep bass sparse below note `48`.

## Step Sequencers and Arpeggiators
> A sequencer repeats a grid of on and off steps; an arpeggiator plays a chord one note at a time.

A step sequencer divides a bar into slots, commonly 16, and each row is a sound. Ticking a box places a hit. An arpeggiator takes the notes of a held chord and cycles through them in an order such as upward, turning one chord into a moving line. Both are cheap to control from game state.

![Top: a sixteen-step grid with kick, snare and hi-hat rows. Bottom: an arpeggio climbing through the notes of a chord over two octaves and repeating.](../assets/05-interactive-generative-music/step-sequencers-and-arpeggiators.svg)

**Agent Spec:** track: 16 steps of `{on, velocity, probability}` · advance inside the [scheduler](#look-ahead-scheduling) · swing `s: 0.5-0.66`: off-beat 16th at `pair_start + s·2·sixteenth_s` · arp: sort chord notes, extend `1-3` octaves; order up, down, up-down (no repeated ends) or random; `note = list[step % len]`; `gate: 0.2-0.9` of step · edit patterns only at bar lines.

## Euclidean Rhythms
> Spread a number of hits as evenly as possible across a number of steps.

Ask for 3 hits in 8 steps and you get the long, long, short pattern found in much Cuban music. The same idea produces many traditional rhythms [10]. Two numbers describe a whole groove, which makes it handy for generators: raise the hit count as tension rises.

![Three rings of steps with filled dots for hits: 3 in 8, 5 in 8 and 7 in 16, each spread as evenly as the step count allows.](../assets/05-interactive-generative-music/euclidean-rhythms.svg)

**Agent Spec:** `E(k,n)`, `0 ≤ k ≤ n` · simple form: `hit[i] = ((i·k) mod n) < k`, a rotation of Bjorklund's result · `E(3,8) = x..x..x.`, `E(5,8) = x.xx.xx.` [10] · rotate: `hit[(i + r) mod n]` · density: change `k` at bar lines · layer voices with different `n` (8, 12, 16) for long cycles · accent step `0` · feeds a [step sequencer](#step-sequencers-and-arpeggiators).

## Generative Music
> Music produced by rules as the game runs, so it keeps changing without repeating exactly.

Rather than storing a finished track, you store choices and limits: which notes are allowed, which tend to follow which, how busy it should be. Loops of unrelated lengths are a simple, powerful trick for ambient music, because they drift against each other for a very long time before lining up again.

![Three loops of 17, 19 and 23 seconds drawn on one timeline. Their start points coincide at zero and then drift apart, so the combination keeps changing.](../assets/05-interactive-generative-music/generative-music.svg)

**Agent Spec:** seeded random ([Seeded Randomness](10-architecture-networking.md#seeded-randomness)) · weighted next note: `w = base[degree] · (|leap| ≤ 2 ? 1 : 0.2)`, rest `p 0.2-0.5` · Markov: `P[current][next]`, rows sum to 1 [11] · ambient: loops `17, 19, 23 s` realign after `7429 s` · constrain key, register, `≤ 4-8` voices · game state sets density, filter, register · change harmony every `4-16 bars` · avoid unweighted random pitches.

## Audio-Reactive Visuals
> Measure the music as it plays and let the numbers drive light, scale or particles.

Three measurements go far. RMS (root mean square) is average loudness over a short window. An FFT (fast Fourier transform) splits sound into frequency bands, so bass can move one thing and hi-hats another. Onset detection spots sudden new hits. Raw values jitter, so smooth them, and never flash hard on every beat.

![A waveform with drum hits, its smoothed loudness curve with a mark at each detected onset, and bars showing bass, middle and high band levels.](../assets/05-interactive-generative-music/audio-reactive-visuals.svg)

**Agent Spec:** `rms = sqrt(mean(x²))` · `fft_size 1024-2048` gives `size/2` bins of `sample_rate/size Hz` [12] · built-in smoothing may default to `0.8` [13] · onset: `flux = Σ max(0, |X_t| - |X_t-1|)²` [14] > `1.5×` recent mean, refractory `100 ms` · smooth `a = 1-exp(-dt/tau)`, attack `10 ms`, release `200 ms` · known sequences: use note times · flashes `≤ 3/s` [15] ([Photosensitivity](13-accessibility-comfort.md#photosensitivity)).

## References

1. [web.dev, *A tale of two clocks*](https://web.dev/articles/audio-scheduling)
2. [MDN, *AudioContext outputLatency*](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/outputLatency)
3. [FMOD Studio docs, *Glossary*](https://www.fmod.com/docs/2.03/studio/glossary.html)
4. [Winifred Phillips, *Pure vertical layering for game music composers*](https://www.gamedeveloper.com/game-platforms/pure-vertical-layering-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-)
5. [Winifred Phillips, *Horizontal resequencing and dynamic transitions*](https://www.gamedeveloper.com/audio/horizontal-resequencing-and-dynamic-transitions-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-)
6. [Signalsmith Audio, *A cheap energy-preserving crossfade*](https://signalsmith-audio.co.uk/writing/2021/cheap-energy-crossfade/)
7. [Wikipedia, *MIDI*](https://en.wikipedia.org/wiki/MIDI)
8. [Wikipedia, *MIDI beat clock*](https://en.wikipedia.org/wiki/MIDI_beat_clock)
9. [Wikipedia, *MIDI tuning standard*](https://en.wikipedia.org/wiki/MIDI_tuning_standard)
10. [Godfried Toussaint, *The Euclidean algorithm generates traditional musical rhythms*](https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf)
11. [Wikipedia, *Markov chain*: music](https://en.wikipedia.org/wiki/Markov_chain)
12. [MDN, *AnalyserNode*](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode)
13. [MDN, *AnalyserNode smoothingTimeConstant*](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/smoothingTimeConstant)
14. [Wikipedia, *Onset (audio)*: onset detection](https://en.wikipedia.org/wiki/Onset_detection)
15. [W3C, *Understanding WCAG 2.3.1: Three Flashes or Below Threshold*](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)
