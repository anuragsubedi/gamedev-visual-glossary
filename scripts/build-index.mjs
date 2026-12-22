// Regenerates the topic overview and entry tables between the markers in INDEX.md.
import { writeFileSync } from 'node:fs';
import { ROOT, join, read, topics } from './lib/repo.mjs';
const all = topics();
const kt = (s) => `~${Math.max(1, Math.round(s.length / 4000))}k`; // rough: 4 characters per token
const overview = ['| # | Topic | Entries | Tokens |', '|---|---|---|---|',
  ...all.map((t) => `| ${t.num} | [${t.title}](topics/${t.file}) | ${t.entries.length} | ${kt(t.md)} |`)].join('\n');
const entries = all.map((t) => [`### ${t.num} ${t.title}`, '', '| Entry | In one line |', '|---|---|',
  ...t.entries.map((e) => `| [${e.name}](topics/${t.file}#${e.id}) | ${e.summary.replace(/\|/g, '\\|')} |`)].join('\n')).join('\n\n');
let md = read('INDEX.md');
for (const [name, body] of Object.entries({ topics: overview, entries })) {
  const re = new RegExp(`(<!-- ${name}:start[^>]*-->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(md)) throw new Error(`INDEX.md: missing ${name} markers`);
  md = md.replace(re, (_, a, b) => `${a}\n${body}\n${b}`);
}
writeFileSync(join(ROOT, 'INDEX.md'), md);
console.log(`INDEX.md: ${all.length} topics, ${all.reduce((a, t) => a + t.entries.length, 0)} entries`);
