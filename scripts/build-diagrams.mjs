// Usage: node scripts/build-diagrams.mjs [topic-number-prefix ...]   e.g. 08
import { readdirSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOT, join } from './lib/repo.mjs';
const want = process.argv.slice(2);
const dir = join(ROOT, 'scripts/diagrams');
for (const f of readdirSync(dir).filter((f) => /^\d\d-.*\.mjs$/.test(f)).sort()) {
  const topic = f.slice(0, -4);
  if (want.length && !want.some((w) => topic.startsWith(w))) continue;
  const set = (await import(pathToFileURL(join(dir, f)))).default;
  const out = join(ROOT, 'assets', topic);
  mkdirSync(out, { recursive: true });
  for (const f of readdirSync(out)) if (f.endsWith('.svg')) rmSync(join(out, f)); // keep examples/
  mkdirSync(out, { recursive: true });
  for (const [name, make] of Object.entries(set)) {
    try { writeFileSync(join(out, `${name}.svg`), make()); } catch (e) { e.message = `${topic}/${name}: ${e.message}`; throw e; }
  }
  console.log(`${topic}: ${Object.keys(set).length} diagrams`);
}
