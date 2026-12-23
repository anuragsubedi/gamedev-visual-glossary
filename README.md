# Game Development & Design Glossary

An illustrated, engine-agnostic reference of the ideas behind 2D and 3D games: 233 entries in 14 topics. Each has a beginner-friendly explanation, a picture, and an **Agent Spec** with the exact values, formulas and pitfalls a person or an AI coding agent can build from.

<img src="assets/08-movement-physics-collision/coyote-time.svg" width="360" alt="Example diagram: a character runs off a ledge and can still jump for about 100 milliseconds">

## Start here

- **Know the word?** Look it up in the [Master Index](INDEX.md), or use the search box on the [website](https://anuragsubedi.github.io/gamedev-visual-glossary/).
- **Only know the problem?** Use [Find by symptom](INDEX.md#find-by-symptom), for example "jump feels floaty".
- **Want a whole subject?** Pick one of the [topics](INDEX.md#topics).
- **Reading offline?** Download the [PDF](glossary.pdf).

Tap a line with a small triangle to open or close that part. Numbers marked `[n]` come from the references at the end of the topic; all others are starting points to tune in your own game.

## Use it with an AI agent

The Markdown works with any agent that can read files. It loads in three steps, so the agent only pays for what it uses:

1. [`SKILL.md`](SKILL.md) says when to use the glossary (about 260 tokens).
2. [`INDEX.md`](INDEX.md) says what exists and where. Searched by keyword, it costs under 1,000 tokens (12,000 if read whole).
3. One `###` entry in `topics/` holds one concept (220 to 480 tokens).

Loading every topic would cost about 84,000 tokens. Agents never need the pictures: the text and alt text carry the same information. Sizes assume 4 characters per token.

<details>
<summary><b>Agents with a skills folder</b></summary>

Claude Code is shown; use your own tool's skills folder.

```bash
git clone --depth 1 \
  https://github.com/anuragsubedi/gamedev-visual-glossary \
  ~/.claude/skills/gamedev-visual-glossary
```

</details>

<details>
<summary><b>Agents that read a rules file</b></summary>

Clone the repository beside your game, then add this to `AGENTS.md`, `CLAUDE.md` or your tool's rules file:

```text
For game feel, movement, camera, UI, audio, AI or
level design work, read
path/to/gamedev-visual-glossary/SKILL.md first.
Then open only the entry you need in topics/ and
implement from its Agent Spec. Do not load images.
```

</details>

<details>
<summary><b>Agents without file access</b></summary>

Give them the raw [INDEX.md](https://raw.githubusercontent.com/anuragsubedi/gamedev-visual-glossary/main/INDEX.md). Its links are relative to the same address.

</details>

## Export the PDF

You need [Node.js](https://nodejs.org) 20 or newer and Chrome, Chromium or Edge.

```bash
node export-pdf.mjs
```

This joins the master index and every topic, in order, into `glossary.pdf`, with every part unfolded and every picture embedded.

<details>
<summary><b>If something goes wrong</b></summary>

- The first run installs three pinned packages, so it needs a network connection.
- If your browser is in an unusual place, set `CHROME_PATH` to its executable.
- The export stops with an error if a picture or internal link is broken.

</details>

## Work on the glossary

<details>
<summary><b>Repository layout</b></summary>

- `INDEX.md`: contents for people, entry point for agents
- `SKILL.md`: short skill description that points to `INDEX.md`
- `topics/`: the glossary itself, one Markdown file per subject
- `assets/<topic>/`: pictures. `.svg` files are generated, `.mmd` files are flowchart sources, `examples/` holds real renders
- [`assets/CREDITS.md`](assets/CREDITS.md): source and licence of every real picture
- `scripts/diagrams/`: the code that draws the diagrams, one module per topic
- `scripts/`: index, diagram, PDF and checking tools
- `_config.yml`, `_layouts/`, `web/`: the website's frame and styles
- `export-pdf.mjs`: builds `glossary.pdf`

Edit `topics/`, the hand-written parts of `INDEX.md`, `.mmd` files and `scripts/diagrams/`. Do not edit SVGs, generated lists or `glossary.pdf` by hand.

</details>

<details>
<summary><b>Add or change an entry</b></summary>

1. Edit a file in `topics/` and copy the shape of a neighbouring entry: `### Name`, a one-line `>` summary, then the Explanation, optional Real example, and Agent Spec parts. Keep the blank lines around `<details>` content, or GitHub shows raw Markdown.
2. For a new diagram, add a function to the matching module in `scripts/diagrams/`. For a flowchart or state machine, add a [Mermaid](https://mermaid.js.org) file, `assets/<topic>/<name>.mmd`.
3. Point to it with `<img src="..." width="360" alt="...">`. The alt text must say everything the picture shows. Flowchart widths are set for you.
4. A real screenshot or render is optional. Save it as JPEG in `assets/<topic>/examples/`, only if its licence allows reuse, and add a line to `assets/CREDITS.md`.
5. Run `npm ci` once, then `npm run build`. It redraws the diagrams, rebuilds the lists and PDF, and checks every link, picture and reference.

`npm run lint:svg` finds diagram labels that overlap or are cut off. For a new subject, add `topics/15-your-topic.md`, link it from the Topics list by running `npm run index`, and add `scripts/diagrams/15-your-topic.mjs` if it has drawings.

</details>

<details>
<summary><b>Website</b></summary>

GitHub Pages renders these same Markdown files with Jekyll, so there is no second copy to update. To publish a fork, open **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

To preview it on your computer you need Ruby. Run `bundle install` once, then `npm run serve`.

</details>

## Licence

No licence has been chosen yet, so the default copyright rules apply. The fonts in `web/fonts/` are under the SIL Open Font License; their licence files are included there. Pictures in `assets/*/examples/` are from the Godot documentation under CC BY 3.0; see [image credits](assets/CREDITS.md).
