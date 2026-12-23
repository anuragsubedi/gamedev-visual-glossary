// Validates the whole glossary. Usage: node scripts/check.mjs [topic-prefix ...]
// With prefixes, only those topics are checked (the index and PDF are skipped).
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { ROOT, IMG, SPEC_PARTS, join, read, slug, topics, topicFiles, stripFences, contentsOf, indexLine, marked } from './lib/repo.mjs';
import { MAX_WIDTH } from './lib/mermaid.mjs';
const only = process.argv.slice(2);
const errs = [], warn = [];
const all = topics();
const docs = ['INDEX.md', 'README.md', 'SKILL.md', 'assets/CREDITS.md'];
const headings = (md) => [...stripFences(md).matchAll(/^#+ (.+)$/gm)].map((m) => m[1]);
const anchors = new Map([...docs, ...topicFiles().map((f) => `topics/${f}`)].map((f) => [f, new Set(headings(read(f)).map(slug))]));

function links(from, md) {
  const base = dirname(from), text = stripFences(md), plain = text.replace(/`[^`\n]*`/g, '');
  for (const [, bang, , href] of text.matchAll(/(!?)\[((?:[^\]\\]|\\.)*)\]\(([^)\s]+)\)/g)) {
    if (bang) errs.push(`${from}: use <img src="..." width="${MAX_WIDTH}" alt="..."> instead of ![](${href}), so the picture keeps its size on GitHub`);
    if (/^(https?|mailto):/.test(href)) continue;
    const [p, hash] = href.split('#');
    const target = p ? join(base, p) : from;
    if (!existsSync(join(ROOT, target))) { errs.push(`${from}: missing file ${href}`); continue; }
    if (hash && anchors.has(target) && !anchors.get(target).has(hash)) errs.push(`${from}: missing anchor ${href}`);
  }
  for (const [tag] of plain.matchAll(/<img [^>]*>/g)) {
    const m = tag.match(IMG);
    if (!m) { errs.push(`${from}: write pictures as <img src="..." width="..." alt="...">, found ${tag.slice(0, 80)}`); continue; }
    if (/^https?:/.test(m[1])) errs.push(`${from}: external image ${m[1]}`);
    else if (!existsSync(join(ROOT, base, m[1]))) errs.push(`${from}: missing image ${m[1]}`);
    if (+m[2] < 1 || +m[2] > MAX_WIDTH) errs.push(`${from}: ${m[1]} is ${m[2]} px wide (max ${MAX_WIDTH})`);
  }
  // Markdown inside <details> only renders with a blank line on both sides of it.
  const open = plain.match(/^<details(?: open)?>\n<summary>.+<\/summary>\n\n/gm)?.length ?? 0;
  if (open !== (plain.match(/<details/g)?.length ?? 0) || open !== (plain.match(/\n\n<\/details>$/gm)?.length ?? 0)) errs.push(`${from}: a <details> block is not closed, or lacks a blank line after <summary> or before </details>`);
  const seen = new Set();
  for (const h of headings(md)) {
    // GitHub Pages drops leading digits and symbols from heading links; GitHub does not. A leading letter works on both.
    if (!/^\p{L}/u.test(h)) errs.push(`${from}: heading "${h}" must start with a letter`);
    if (seen.has(slug(h))) errs.push(`${from}: duplicate heading "${h}"`); seen.add(slug(h));
  }
}

for (const t of all) {
  if (only.length && !only.some((o) => t.file.startsWith(o))) continue;
  const at = (e) => `${t.file} > ${e.name}`;
  if (!t.title || !t.intro) errs.push(`${t.file}: needs a title and an intro paragraph`);
  if (marked(t.md, 'contents') !== contentsOf(t)) errs.push(`${t.file}: Contents list is missing or out of date; run npm run index`);
  for (const g of t.groups) {
    if (!g.entries.length || g.lead) errs.push(`${t.file} > ${g.name}: a ## group holds only ### entries`);
    if (!g.closed) errs.push(`${t.file} > ${g.name}: must end with [Back to contents](#contents)`);
  }
  const used = new Set(), cited = new Set();
  for (const e of t.entries) {
    if (!e.ok) { errs.push(`${at(e)}: does not follow the entry shape: "> summary", Explanation with one picture, optional Real example, Agent Spec (see README)`); continue; }
    if (e.summary.length > 125) errs.push(`${at(e)}: summary is ${e.summary.length} chars (max 125)`);
    if (/^#|^\*\*|<img/m.test(e.text)) errs.push(`${at(e)}: explanation must be plain paragraphs and one picture`);
    if (e.image.src.includes('/examples/')) errs.push(`${at(e)}: the first picture must be a diagram`);
    if (e.example) {
      if (!e.example.src.includes('/examples/')) errs.push(`${at(e)}: real examples belong in examples/`);
      if (!/ Image: \[.+\]\(https:\S+\), .+\.$/.test(e.example.caption)) errs.push(`${at(e)}: caption must end with "Image: [source](url), licence."`);
      if (!read('assets/CREDITS.md').includes(e.example.src.replace('../assets/', ''))) errs.push(`${at(e)}: add ${e.example.src} to assets/CREDITS.md`);
    }
    for (const { alt, src } of [e.image, e.example].filter(Boolean)) {
      if (alt.length < 30) errs.push(`${at(e)}: alt text too short to replace the picture`);
      if (!src.startsWith(`../assets/${t.key}/`)) errs.push(`${at(e)}: image must live in assets/${t.key}/`);
      used.add(src.replace(`../assets/${t.key}/`, ''));
    }
    const order = e.spec.map((p) => SPEC_PARTS.indexOf(p.label));
    if (order.some((n, i) => n < 0 || n <= (order[i - 1] ?? -1))) errs.push(`${at(e)}: Agent Spec parts must be ${SPEC_PARTS.join(', ')}, in that order (found ${e.spec.map((p) => p.label).join(', ')})`);
    if (!e.spec.some((p) => p.label === SPEC_PARTS[0] || p.label === SPEC_PARTS[1])) errs.push(`${at(e)}: Agent Spec needs values or rules`);
    const words = e.text.split(/\s+/).length, specWords = e.spec.flatMap((p) => p.items).join(' ').split(/\s+/).length;
    if (words < 25 || words > 110) warn.push(`${at(e)}: explanation is ${words} words (aim 35-90)`);
    if (specWords > 105) warn.push(`${at(e)}: Agent Spec is ${specWords} words (aim under 90)`);
    for (const m of e.body.matchAll(/\[(\d+)\](?!\()/g)) cited.add(+m[1]);
  }
  const have = t.references.map((r) => r.n);
  have.forEach((n, i) => { if (n !== i + 1) errs.push(`${t.file}: references must be numbered 1..n in order`); });
  for (const n of cited) if (!have.includes(n)) errs.push(`${t.file}: [${n}] has no reference`);
  for (const n of have) if (!cited.has(n)) errs.push(`${t.file}: reference ${n} is never cited`);
  const dir = join(ROOT, 'assets', t.key);
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.\w+$/.test(f)) : [];
  for (const f of files) {
    if (f.endsWith('.mmd')) { if (!files.includes(f.replace(/mmd$/, 'svg'))) errs.push(`assets/${t.key}/${f}: not drawn yet; run npm run diagrams`); } else if (!used.has(f)) errs.push(`assets/${t.key}/${f}: not used by any entry`);
  }
  links(`topics/${t.file}`, t.md);
}

if (!only.length) {
  const idx = read('INDEX.md');
  for (const t of all) for (const e of t.entries) if (!idx.includes(`${indexLine(t, e)}\n`)) errs.push(`INDEX.md: ${t.file}#${e.id} is missing or out of date; run npm run index`);
  for (const f of docs) links(f, read(f));
  if (!existsSync(join(ROOT, 'glossary.pdf')) || statSync(join(ROOT, 'glossary.pdf')).size < 1e5) errs.push('glossary.pdf is missing; run npm run pdf');
}
warn.forEach((w) => console.log('warn  ' + w));
errs.forEach((e) => console.log('ERROR ' + e));
console.log(`${all.length} topics, ${all.reduce((a, t) => a + t.entries.length, 0)} entries: ${errs.length} errors, ${warn.length} warnings`);
process.exit(errs.length ? 1 : 0);
