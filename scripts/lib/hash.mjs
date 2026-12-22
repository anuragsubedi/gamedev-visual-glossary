// Fingerprint of everything the website is generated from, so checks can spot a stale docs/ folder.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { ROOT, join } from './repo.mjs';
const walk = (p) => statSync(join(ROOT, p)).isDirectory() ? readdirSync(join(ROOT, p)).sort().flatMap((f) => walk(`${p}/${f}`)) : [p];
export function sourceHash() {
  const h = createHash('sha256');
  for (const f of ['INDEX.md', 'topics', 'assets', 'site', 'scripts/build-site.mjs', 'scripts/lib'].flatMap(walk)) h.update(f).update(readFileSync(join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 16);
}
