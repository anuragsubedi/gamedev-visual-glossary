// Validates the whole glossary. Usage: node scripts/check.mjs [topic-prefix ...]
// With prefixes, only those topics are checked (index and site freshness are skipped).
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { ROOT, join, read, slug, topics, topicFiles, stripFences } from './lib/repo.mjs';
import { sourceHash } from './lib/hash.mjs';
const only = process.argv.slice(2);
const errs = [], warn = [];
const all = topics();
const anchors = new Map(all.map((t) => [`topics/${t.file}`, new Set([slug(t.title), ...t.entries.map((e) => e.id), 'references'])]));
for (const f of ['INDEX.md', 'README.md', 'SKILL.md']) if (existsSync(join(ROOT, f))) anchors.set(f, new Set([...stripFences(read(f)).matchAll(/^#+ (.+)$/gm)].map((m) => slug(m[1]))));
const exists = new Set(topicFiles());

function links(from, md) {
  const base = dirname(from);
  for (const [, bang, , href] of stripFences(md).matchAll(/(!?)\[((?:[^\]\\]|\\.)*)\]\(([^)\s]+)\)/g)) {
    if (/^https?:/.test(href)) { if (bang) errs.push(`${from}: external image ${href}`); continue; }
    if (href.startsWith('mailto:')) continue;
    const [p, hash] = href.split('#');
    const target = p ? join(base, p) : from;
    if (!existsSync(join(ROOT, target))) { errs.push(`${from}: missing file ${href}`); continue; }
    if (hash && anchors.has(target) && !anchors.get(target).has(hash)) errs.push(`${from}: missing anchor ${href}`);
  }
}

for (const t of all) {
  if (only.length && !only.some((o) => t.file.startsWith(o))) continue;
  const at = (e) => `${t.file} > ${e.name}`;
  if (!t.title || !t.intro) errs.push(`${t.file}: needs a title and an intro paragraph`);
  const ids = new Set(), used = new Set(), cited = new Set();
  for (const e of t.entries) {
    if (ids.has(e.id)) errs.push(`${at(e)}: duplicate heading`); ids.add(e.id);
    if (!e.body.startsWith('> ') || !e.summary) errs.push(`${at(e)}: must open with a one-line "> summary"`);
    if (e.summary.length > 125) errs.push(`${at(e)}: summary is ${e.summary.length} chars (max 125)`);
    const pics = [...e.body.matchAll(/^!\[(.*)\]\((\S+)\)$/gm)], isEx = (m) => m[2].includes('/examples/');
    const imgs = pics.filter((m) => !isEx(m)), mer = [...e.body.matchAll(/^```mermaid$/gm)];
    if (imgs.length + mer.length !== 1) errs.push(`${at(e)}: needs exactly one visual, found ${imgs.length + mer.length}`);
    // Optional second picture: a real example, which must carry a caption with its source and licence.
    if (pics.filter(isEx).length > 1) errs.push(`${at(e)}: at most one real example`);
    for (const m of pics.filter(isEx)) {
      if (!/^\n\n\*Real example: .+ Image: \[.+\]\(https:\S+\), .+\*$/m.test(e.body.slice(m.index + m[0].length).split(/\n(?=\n\*\*)/)[0])) errs.push(`${at(e)}: real example needs a "*Real example: ... Image: [source](url), licence.*" line`);
      if (!read('assets/CREDITS.md').includes(m[2].replace('../assets/', ''))) errs.push(`${at(e)}: add ${m[2]} to assets/CREDITS.md`);
    }
    for (const [, alt, src] of pics) {
      if (alt.length < 30) errs.push(`${at(e)}: alt text too short to replace the picture`);
      if (!src.startsWith(`../assets/${t.key}/`)) errs.push(`${at(e)}: image must live in assets/${t.key}/`);
      used.add(src.replace(`../assets/${t.key}/`, ''));
    }
    const spec = e.body.match(/^\*\*Agent Spec:\*\* (.+)$/m);
    if (!spec) errs.push(`${at(e)}: missing "**Agent Spec:** " line`);
    else if (!e.body.endsWith(spec[0])) errs.push(`${at(e)}: Agent Spec must be the last line`);
    const prose = e.body.split('\n').filter((l) => l && !/^(>|!\[|\*\*Agent|\*Real example)/.test(l)).join(' ').replace(/```mermaid.*?```/s, '').trim();
    const words = prose.split(/\s+/).length;
    if (words < 25 || words > 110) warn.push(`${at(e)}: explanation is ${words} words (aim 35-90)`);
    if (spec && spec[1].split(/\s+/).length > 105) warn.push(`${at(e)}: Agent Spec is ${spec[1].split(/\s+/).length} words (aim under 90)`);
    for (const m of stripFences(e.body).matchAll(/\[(\d+)\](?!\()/g)) cited.add(+m[1]);
  }
  const have = t.references.map((r) => r.n);
  have.forEach((n, i) => { if (n !== i + 1) errs.push(`${t.file}: references must be numbered 1..n in order`); });
  for (const n of cited) if (!have.includes(n)) errs.push(`${t.file}: [${n}] has no reference`);
  for (const n of have) if (!cited.has(n)) errs.push(`${t.file}: reference ${n} is never cited`);
  const dir = join(ROOT, 'assets', t.key);
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.\w+$/.test(f)) : [];
  for (const f of files) if (!used.has(f)) errs.push(`assets/${t.key}/${f}: not used by any entry`);
  links(`topics/${t.file}`, t.md);
}

if (!only.length) {
  const idx = read('INDEX.md');
  for (const t of all) for (const e of t.entries) if (!idx.includes(`(topics/${t.file}#${e.id})`)) errs.push(`INDEX.md: missing ${t.file}#${e.id}; run npm run index`);
  for (const f of ['INDEX.md', 'README.md', 'SKILL.md', 'assets/CREDITS.md']) links(f, read(f));
  if (!existsSync(join(ROOT, 'docs/.source-hash')) || read('docs/.source-hash').trim() !== sourceHash()) errs.push('docs/ is out of date; run npm run site');
  if (!existsSync(join(ROOT, 'glossary.pdf')) || statSync(join(ROOT, 'glossary.pdf')).size < 1e5) errs.push('glossary.pdf is missing; run npm run pdf');
}
warn.forEach((w) => console.log('warn  ' + w));
errs.forEach((e) => console.log('ERROR ' + e));
console.log(`${all.length} topics, ${all.reduce((a, t) => a + t.entries.length, 0)} entries: ${errs.length} errors, ${warn.length} warnings`);
process.exit(errs.length ? 1 : 0);
