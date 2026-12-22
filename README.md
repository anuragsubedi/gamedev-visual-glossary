# Game Development & Design Glossary

An illustrated, engine-agnostic reference of the ideas behind 2D and 3D games. Every entry has a beginner-friendly explanation, a picture, and an **Agent Spec**: the exact parameters, formulas and pitfalls a person or an AI coding agent can build from.

![Example diagram: a character runs off a ledge and can still jump for about 100 milliseconds](assets/08-movement-physics-collision/coyote-time.svg)

**Browse it:** [website](https://anuragsubedi.github.io/gamedev-visual-glossary/) · [master index](INDEX.md) · [PDF](glossary.pdf)

## Browse the glossary

- **Know the word?** Look it up in [INDEX.md](INDEX.md), or use the search box on the website.
- **Only know the problem?** Use [Find by symptom](INDEX.md#find-by-symptom), for example "jump feels floaty".
- **Want to read a whole subject?** Open a file in [`topics/`](topics). GitHub shows the diagrams in place.

Numbers marked `[n]` come from the numbered reference at the end of that topic. All other numbers are starting points to tune in your own game.

## Use it as an AI agent skill

The Markdown works with any agent that can read files. It loads in three steps, so the agent only pays for what it uses:

| Step | File | Rough size |
|---|---|---|
| 1. When to use it | [`SKILL.md`](SKILL.md) | about 280 tokens |
| 2. What exists and where | [`INDEX.md`](INDEX.md), searched by keyword | under 1,000 tokens (11,000 if read whole) |
| 3. One concept | one `##` section in `topics/` | 180 to 420 tokens |

Loading every topic would cost about 69,000 tokens. Agents never need the images: the text and alt text carry the same information. (Sizes assume 4 characters per token.)

**Agents that support skills folders** (Claude Code shown; use your tool's skills folder):

```bash
git clone --depth 1 https://github.com/anuragsubedi/gamedev-visual-glossary ~/.claude/skills/gamedev-visual-glossary
```

**Any other agent:** clone the repository next to your project, or add it as a submodule, and put this in your agent's instruction file (`AGENTS.md`, `CLAUDE.md`, `.cursorrules` or similar):

```text
For game feel, movement, camera, UI, audio, AI or level design work, read
path/to/gamedev-visual-glossary/SKILL.md first. Then open only the entry you
need in topics/ and implement from its "Agent Spec" line. Do not load images.
```

**Agents without file access:** give them `https://raw.githubusercontent.com/anuragsubedi/gamedev-visual-glossary/main/INDEX.md`, or the website's [`llms.txt`](docs/llms.txt).

## Export the PDF

You need [Node.js](https://nodejs.org) 20 or newer and Chrome, Chromium or Edge.

```bash
node export-pdf.mjs
```

This joins the master index and every topic, in order, into `glossary.pdf` with all diagrams embedded. The first run installs three pinned packages. If your browser is in an unusual place, set `CHROME_PATH` to its executable. The export stops with an error if an image, diagram or internal link is broken.

## Repository layout

```text
INDEX.md            master index: contents for people, entry point for agents
SKILL.md            short skill description that points to INDEX.md
topics/             the glossary itself, one Markdown file per subject
assets/<topic>/     generated SVG diagrams, grouped by topic; examples/ holds real renders
assets/CREDITS.md   source and licence of every real picture
scripts/diagrams/   the code that draws them, one module per topic
scripts/, site/     index, website and checking tools; website styles
docs/               generated website, served by GitHub Pages
export-pdf.mjs      builds glossary.pdf
```

`topics/`, the hand-written parts of `INDEX.md`, and `scripts/diagrams/` are the sources. Do not edit the SVGs, `docs/` or `glossary.pdf` by hand.

## Add or change an entry

1. Edit a file in `topics/`. Copy the shape of an existing entry: a one-line `>` summary, a short explanation, one visual, then the `**Agent Spec:**` line.
2. For a new diagram, add a function to the matching module in `scripts/diagrams/`. Use an inline Mermaid block instead for flows and state machines.
3. A real screenshot or render is an optional second picture. Save it as JPEG in `assets/<topic>/examples/`, only if its licence allows reuse, then add its `*Real example: ...*` caption and a row in [`assets/CREDITS.md`](assets/CREDITS.md).
4. Run `npm ci` once, then `npm run build`. It redraws the diagrams, rebuilds the index, website and PDF, and checks every link, image and reference.

`npm run lint:svg` finds diagram labels that overlap or are cut off. For a new subject, add `topics/15-your-topic.md` and, if it has drawings, `scripts/diagrams/15-your-topic.mjs`. Everything else picks it up.

## Website

`docs/` is plain static files with no trackers or outside requests. To publish a fork, open **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/docs`. Update the addresses at the top of `scripts/build-site.mjs`.

## Licence

No licence has been chosen yet, so the default copyright rules apply. The fonts in `site/fonts/` are under the SIL Open Font License; their licence files are included there. Pictures in `assets/*/examples/` are from the Godot documentation under CC BY 3.0; see [image credits](assets/CREDITS.md).
