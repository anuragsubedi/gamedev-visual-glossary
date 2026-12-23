// Regenerates the lists between the markers in INDEX.md, and the Contents list of every topic.
import { writeFileSync } from 'node:fs';
import { ROOT, join, read, topics, contentsOf, indexLine, fill } from './lib/repo.mjs';
for (const t of topics()) {
  const md = fill(t.md, 'contents', contentsOf(t), t.file);
  if (md !== t.md) writeFileSync(join(ROOT, 'topics', t.file), md);
}
const all = topics();
const kt = (s) => `about ${Math.max(1, Math.round(s.length / 4000))}k tokens`; // rough: 4 characters per token
const overview = all.map((t) => `${+t.num}. [${t.title}](topics/${t.file}): ${t.entries.length} entries, ${kt(t.md)}`).join('\n');
const entries = all.map((t) => `### ${t.title}\n\n<details>\n<summary><b>${t.entries.length} entries</b></summary>\n\n${t.groups.map((g) =>
  `**${g.name}**\n\n${g.entries.map((e) => indexLine(t, e)).join('\n')}`).join('\n\n')}\n\n</details>`).join('\n\n');
let md = read('INDEX.md');
md = fill(fill(md, 'topics', overview, 'INDEX.md'), 'entries', entries, 'INDEX.md');
writeFileSync(join(ROOT, 'INDEX.md'), md);
console.log(`INDEX.md: ${all.length} topics, ${all.reduce((a, t) => a + t.entries.length, 0)} entries`);
