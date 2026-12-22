// Shared parsing of the Markdown sources. Everything (index, site, PDF, checks) goes through here.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export { join };
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** GitHub-compatible heading slug. */
export const slug = (s) => s.trim().toLowerCase().replace(/[`*]/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

export function parseTopic(file) {
  const md = read(`topics/${file}`);
  const [head, ...parts] = md.split(/^## /m);
  const title = head.match(/^# (.+)$/m)?.[1];
  const intro = head.replace(/^# .+$/m, '').trim();
  const sections = parts.map((p) => { const i = p.indexOf('\n'); const name = p.slice(0, i).trim(); return { name, id: slug(name), body: p.slice(i + 1).trim() }; });
  const refs = sections.find((s) => s.name === 'References');
  const entries = sections.filter((s) => s !== refs).map((s) => ({ ...s, summary: s.body.match(/^> (.+)$/m)?.[1] ?? '' }));
  const references = [...(refs?.body.matchAll(/^(\d+)\. (.+)$/gm) ?? [])].map((m) => ({ n: +m[1], text: m[2] }));
  return { file, key: file.replace(/\.md$/, ''), num: file.slice(0, 2), title, intro, entries, references, md };
}
export const topicFiles = () => readdirSync(join(ROOT, 'topics')).filter((f) => /^\d\d-.*\.md$/.test(f)).sort();
export const topics = () => topicFiles().map(parseTopic);
/** Lines outside fenced code. */
export const stripFences = (s) => s.replace(/^```[\s\S]*?^```$/gm, '');
