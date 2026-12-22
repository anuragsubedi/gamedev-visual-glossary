---
name: gamedev-visual-glossary
description: Engine-agnostic reference of game development and design concepts with concrete parameters, formulas, timings and pitfalls. Use when building or tuning a 2D or 3D game - game feel, jumping, collision, camera, animation, shaders, lighting, UI/HUD, audio, adaptive or generative music, AI, pathfinding, netcode, level design, economy, accessibility or performance - or when a request uses vague terms such as "juicy", "floaty", "snappy" or "readable".
---

# Game Development & Design Glossary

1. Search [INDEX.md](INDEX.md) for words from the task, for example `grep -iE 'jump|ledge|floaty' INDEX.md`. Each match names one entry and its file. Read its "Find by symptom" table if nothing matches.
2. Open only the matching `##` section in `topics/`. INDEX.md has a one-line command for that.
3. Implement from the **Agent Spec** line, exposing its numbers as tunable settings.

Never load `assets/`, `docs/` or `glossary.pdf`; the text already contains everything the pictures show.
