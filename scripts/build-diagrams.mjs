// Draws every picture: scripts/diagrams/*.mjs -> SVG, and assets/<topic>/*.mmd (Mermaid flowcharts) -> SVG.
// Usage: node scripts/build-diagrams.mjs [topic-number-prefix ...]   e.g. 08
import { existsSync, readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOT, join, topicFiles } from './lib/repo.mjs';
import { launch } from './lib/chrome.mjs';
import { renderFlows, shownWidth } from './lib/mermaid.mjs';
const want = process.argv.slice(2);
const list = topicFiles().map((f) => f.slice(0, -3)).filter((t) => !want.length || want.some((w) => t.startsWith(w)));
const jobs = [];
for (const topic of list) {
  const out = join(ROOT, 'assets', topic), src = join(ROOT, 'scripts/diagrams', `${topic}.mjs`);
  mkdirSync(out, { recursive: true });
  const flows = readdirSync(out).filter((f) => f.endsWith('.mmd')).map((f) => f.slice(0, -4));
  const set = existsSync(src) ? (await import(pathToFileURL(src))).default : {};
  for (const f of readdirSync(out)) if (f.endsWith('.svg') && !(f.slice(0, -4) in set) && !flows.includes(f.slice(0, -4))) rmSync(join(out, f)); // left over from a removed or renamed picture
  for (const [name, make] of Object.entries(set)) {
    if (flows.includes(name)) throw new Error(`${topic}/${name}: drawn in scripts/diagrams and also present as .mmd`);
    try { writeFileSync(join(out, `${name}.svg`), make()); } catch (e) { e.message = `${topic}/${name}: ${e.message}`; throw e; }
  }
  jobs.push(...flows.map((name) => ({ id: `${topic}/${name}`, topic, name, code: readFileSync(join(out, `${name}.mmd`), 'utf8') })));
  console.log(`${topic}: ${Object.keys(set).length} diagrams, ${flows.length} flowcharts`);
}
if (jobs.length) {
  const browser = await launch();
  try {
    const done = await renderFlows(browser, jobs);
    for (const topic of new Set(jobs.map((j) => j.topic))) {
      const file = join(ROOT, 'topics', `${topic}.md`), old = readFileSync(file, 'utf8');
      let md = old;
      for (const j of jobs.filter((x) => x.topic === topic)) {
        const svg = done.get(j.id);
        writeFileSync(join(ROOT, 'assets', `${j.id}.svg`), svg);
        md = md.replace(new RegExp(`(<img src="\\.\\./assets/${j.id}\\.svg" width=")\\d+`), (_, a) => a + shownWidth(svg));
      }
      if (md !== old) writeFileSync(file, md);
    }
  } finally { await browser.close(); }
}
