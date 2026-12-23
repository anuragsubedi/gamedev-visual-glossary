// Shared parsing of the Markdown sources. Everything (index, contents, PDF, checks) goes through here.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export { join };
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** GitHub-compatible heading slug. */
export const slug = (s) => s.trim().toLowerCase().replace(/[`*]/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

export const IMG = /<img src="([^"]+)" width="(\d+)" alt="([^"]*)">/;
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const image = (s) => { const [, src, width, alt] = s.match(IMG); return { src, width: +width, alt: unesc(alt) }; };

// The one shape every entry has. "Real example" is optional.
const ENTRY = new RegExp(String.raw`^> (?<summary>.+)\n\n<details open>\n<summary><b>Explanation</b></summary>\n\n(?<text>[\s\S]+?)\n\n(?<pic>${IMG.source.replace(/\((?!\?)/g, '(?:')})\n\n</details>`
  + String.raw`(?:\n\n<details>\n<summary><b>Real example</b></summary>\n\n(?<ex>${IMG.source.replace(/\((?!\?)/g, '(?:')})\n\n(?<caption>.+)\n\n</details>)?`
  + String.raw`\n\n<details>\n<summary><b>Agent Spec</b></summary>\n\n(?<spec>[\s\S]+?)\n\n</details>$`);
export const SPEC_PARTS = ['Values and formulas', 'Rules', 'Pair with', 'Avoid'];

function parseEntry(name, body, group) {
  const g = body.match(ENTRY)?.groups;
  const e = { name, id: slug(name), group, body, ok: !!g && !/<\/?(details|summary)/.test(g.text + g.spec) };
  if (!g) return { ...e, summary: body.match(/^> (.+)$/m)?.[1] ?? '', text: '', spec: [] };
  const spec = g.spec.split(/\n\n(?=\*\*)/).map((p) => {
    const inline = p.match(/^\*\*(Pair with):\*\* (.+)$/);
    if (inline) return { label: inline[1], items: [inline[2]] };
    const list = p.match(/^\*\*(.+?)\*\*\n\n((?:- .+(?:\n|$))+)$/);
    return list ? { label: list[1], items: list[2].trim().split('\n').map((x) => x.slice(2)) } : { label: `unreadable: ${p.slice(0, 40)}`, items: [] };
  });
  return { ...e, summary: g.summary, text: g.text, image: image(g.pic), example: g.ex && { ...image(g.ex), caption: g.caption }, spec };
}

export function parseTopic(file) {
  const md = read(`topics/${file}`);
  const [head, ...parts] = md.split(/^## /m);
  const title = head.match(/^# (.+)$/m)?.[1];
  const intro = head.replace(/^# .+$/m, '').trim();
  const sections = parts.map((p) => { const i = p.indexOf('\n'); return { name: p.slice(0, i).trim(), body: p.slice(i + 1).trim() }; });
  const refs = sections.find((s) => s.name === 'References'), contents = sections.find((s) => s.name === 'Contents');
  const groups = sections.filter((s) => s !== refs && s !== contents).map(({ name, body }) => {
    const [lead, ...items] = body.replace(/\n\n\[Back to contents\]\(#contents\)$/, '').split(/^### /m);
    return { name, id: slug(name), lead: lead.trim(), closed: body.endsWith('[Back to contents](#contents)'),
      entries: items.map((p) => { const i = p.indexOf('\n'); return parseEntry(p.slice(0, i).trim(), p.slice(i + 1).trim(), name); }) };
  });
  const references = [...(refs?.body.matchAll(/^(\d+)\. (.+)$/gm) ?? [])].map((m) => ({ n: +m[1], text: m[2] }));
  return { file, key: file.replace(/\.md$/, ''), num: file.slice(0, 2), title, intro, contents, groups, entries: groups.flatMap((g) => g.entries), references, md };
}
export const topicFiles = () => readdirSync(join(ROOT, 'topics')).filter((f) => /^\d\d-.*\.md$/.test(f)).sort();
export const topics = () => topicFiles().map(parseTopic);
/** The generated list under a topic's Contents heading. */
export const contentsOf = (t) => `<details>\n<summary><b>${t.entries.length} entries in ${t.groups.length} groups</b></summary>\n\n${t.groups.map((g) =>
  `- [${g.name}](#${g.id})\n${g.entries.map((e) => `  - [${e.name}](#${e.id})`).join('\n')}`).join('\n')}\n\n</details>`;
/** An entry's line in INDEX.md. Other names given in the explanation are added, so a search for them finds it. */
export function indexLine(t, e) {
  const known = `${e.name} ${e.summary}`.toLowerCase();
  const names = [...e.text.matchAll(/\b(?:also called|shortened to|(?:often|sometimes) called) ([^.,;:()[]+)/gi)].flatMap((m) => m[1].split(' or ')).map((s) => s.trim().replace(/^an? /, '')).filter((s) => s.length < 35 && !known.includes(s.toLowerCase()));
  return `- [${e.name}](topics/${t.file}#${e.id}): ${e.summary}${names.length ? ` Also: ${names.join(', ')}.` : ''}`;
}
/** Text between two generated-content markers. */
export const marked = (md, name) => md.match(new RegExp(`<!-- ${name}:start[^>]*-->\\n([\\s\\S]*?)\\n?<!-- ${name}:end -->`))?.[1];
export function fill(md, name, body, file) {
  if (marked(md, name) === undefined) throw new Error(`${file}: missing ${name} markers`);
  return md.replace(new RegExp(`(<!-- ${name}:start[^>]*-->)[\\s\\S]*?(<!-- ${name}:end -->)`), (_, a, b) => `${a}\n${body}\n${b}`);
}
/** Lines outside fenced code. */
export const stripFences = (s) => s.replace(/^```[\s\S]*?^```$/gm, '');
