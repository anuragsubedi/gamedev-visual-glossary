// Finds clipped or overlapping labels by measuring real text boxes in Chrome.
// Usage: node scripts/lint-svg.mjs [topic-prefix ...] [--sheet out-dir]  (--sheet also writes PNG contact sheets)
import { existsSync, readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { launch } from './lib/chrome.mjs';
import { ROOT, join } from './lib/repo.mjs';
const args = process.argv.slice(2);
const si = args.indexOf('--sheet');
const sheet = si >= 0 ? args.splice(si, 2)[1] : null;
const browser = await launch();
const page = await browser.newPage();
await page.setViewport({ width: 1340, height: 900 });
let bad = 0, total = 0;
for (const topic of readdirSync(join(ROOT, 'assets')).filter((d) => /^\d\d-/.test(d)).sort()) {
  if (args.length && !args.some((a) => topic.startsWith(a))) continue;
  const files = readdirSync(join(ROOT, 'assets', topic)).filter((f) => f.endsWith('.svg') && !existsSync(join(ROOT, 'assets', topic, f.replace(/svg$/, 'mmd')))) // Mermaid lays out its own labels;
  const per = 8;
  for (let i = 0; i < files.length; i += per) {
    const part = files.slice(i, i + per);
    // Prefix ids so inlined diagrams cannot steal each other's gradients or clips.
    const cells = part.map((f, k) => { const p = `d${i + k}-`; return `<figure data-f="${f}">${readFileSync(join(ROOT, 'assets', topic, f), 'utf8').replace(/id="/g, `id="${p}`).replace(/url\(#/g, `url(#${p}`).replace(/href="#/g, `href="#${p}`)}<figcaption>${f}</figcaption></figure>`; });
    await page.setContent(`<style>body{margin:10px;background:#555;display:grid;grid-template-columns:640px 640px;gap:10px;font:16px sans-serif;color:#fff}figure{margin:0}svg{display:block}</style>${cells.join('')}`);
    const issues = await page.evaluate(() => [...document.querySelectorAll('figure')].flatMap((fig) => {
      const out = [], s = fig.querySelector('svg'), R = s.getBoundingClientRect();
      const T = [...s.querySelectorAll('text')].filter((t) => t.textContent.trim()).map((t) => { const r = t.getBoundingClientRect(); const pad = r.height * 0.18; return { t: t.textContent, l: r.left, r: r.right, a: r.top + pad, b: r.bottom - pad }; });
      for (const t of T) if (t.l < R.left + 8 || t.r > R.right - 8 || t.a < R.top + 2 || t.b > R.bottom - 2) out.push(`${fig.dataset.f}: "${t.t}" is clipped or touches the edge`);
      T.forEach((p, i) => T.slice(i + 1).forEach((q) => { if (p.l < q.r - 1 && q.l < p.r - 1 && p.a < q.b - 1 && q.a < p.b - 1) out.push(`${fig.dataset.f}: "${p.t}" overlaps "${q.t}"`); }));
      return out;
    }));
    issues.forEach((m) => console.log(`${topic}/${m}`));
    bad += issues.length; total += part.length;
    if (sheet) { mkdirSync(sheet, { recursive: true }); await page.screenshot({ path: join(sheet, `${topic}-${i / per + 1}.png`), fullPage: true }); }
  }
}
await browser.close();
console.log(`${total} diagrams checked, ${bad} label problems`);
process.exit(bad ? 1 : 0);
