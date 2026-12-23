// Builds the single HTML document that export-pdf.mjs prints.
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOT, join, read, parseTopic } from './repo.mjs';
import { renderer, entryHtml, escHtml } from './render.mjs';

const css = `
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;color:#1a2233;font:10.4pt/1.5 Inter,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:#0b5e8c;text-decoration:none}h1,h2,h3,h4{line-height:1.2;break-after:avoid}h1{font-size:23pt;margin:0 0 3mm}
code{font:.88em ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace;background:#eaeef5;border-radius:3px;padding:.08em .3em;overflow-wrap:anywhere}
.cover{height:262mm;display:flex;flex-direction:column;justify-content:center;background:#0f1522;color:#f3f6fb;border-radius:4mm;padding:18mm;break-after:page}
.cover h1{font-size:38pt;letter-spacing:-.02em;max-width:13em}.cover p{font-size:13pt;color:#b7c3d8;max-width:32em}.cover img{width:100%;margin-top:12mm;border:1px solid #4a5b7a;border-radius:3mm}
.index h2{font-size:15pt;margin:7mm 0 2mm}.index h3{font-size:12pt;margin:6mm 0 1.5mm}
.index ul,.index ol{padding-left:5mm;margin:1mm 0 3mm}.index li{margin:.7mm 0;break-inside:avoid}.index p{margin:2.5mm 0 1mm;break-after:avoid}
.topic{break-before:page}.intro{font-size:11.4pt;color:#4d5a72;margin:0 0 5mm;border-bottom:.5mm solid #1a2233;padding-bottom:4mm}
.entry{break-inside:avoid;margin:0 0 6.5mm;display:grid;grid-template-columns:minmax(0,1fr) 88mm;column-gap:6mm}.group{font-size:16pt;margin:6mm 0 3.5mm;padding-top:2.5mm;border-top:.5mm solid #1a2233}.intro+.group{border:0;padding:0;margin-top:0}
.entry>h3,.entry>.summary,.entry>.spec{grid-column:1/-1}.entry h3{font-size:15pt;margin:0 0 .8mm}.summary{font-weight:600;color:#33405a;margin:0 0 2mm}.entry p{margin:0 0 2.2mm}
figure{margin:.5mm 0 3mm;text-align:center}.pic img{display:block;width:100%;height:auto;border-radius:2.5mm}.example img{display:block;width:100%;border-radius:2.5mm}.example{grid-column:1/-1;display:grid;grid-template-columns:88mm 1fr;gap:5mm;align-items:center;text-align:left}.example figcaption{font-size:9.2pt;color:#4d5a72}.flow{align-self:start}.flow img{display:block;margin:auto;max-height:66mm;max-width:100%}
.spec{background:#f1f4f9;border-radius:2mm;padding:2.2mm 3.4mm;font-size:9.2pt;line-height:1.38}/* Floats, not a nested grid: Chrome splits entries across pages when grids are nested. */
.spec h4{float:left;clear:left;width:19mm;font-size:9pt;margin:0;color:#4d5a72}.spec ul,.entry .spec p{margin:0 0 1.1mm 22mm}.spec ul{padding-left:3.6mm}.spec li{margin:0 0 .3mm}.spec::after{content:"";display:block;clear:both}
.cite{font-size:.82em}.refs{font-size:8.6pt}.refs ol{columns:2;column-gap:8mm;padding-left:5mm}.refs li{break-inside:avoid;margin:.6mm 0}.refs h2{font-size:13pt}`;

export function buildPdfHtml() {
  const index = read('INDEX.md');
  const order = [...new Set([...index.matchAll(/\]\(topics\/([\w-]+\.md)\)/g)].map((m) => m[1]))]; // master index decides the order
  const list = order.map(parseTopic);
  let key = 'index';
  const idFor = (file, hash) => `${file.replace(/\.md$/, '')}${hash ? `--${hash}` : ''}`;
  const ctx = {
    image: (src) => pathToFileURL(join(ROOT, 'topics', src)).href,
    isFlow: (src) => existsSync(join(ROOT, 'topics', src.replace(/\.svg$/, '.mmd'))),
    citeHref: (n) => `#${key}--ref-${n}`,
    headingId: (id) => `${key}--${id}`,
    link: (href) => {
      if (/^https?:/.test(href)) return href;
      const [p, hash] = href.split('#');
      const file = p.split('/').pop();
      if (!file) return `#${key}--${hash}`;
      if (order.includes(file)) return `#${idFor(file, hash)}`;
      return '#index';
    },
  };
  const r = renderer(ctx);
  const indexHtml = r.block(index.replace(/^# .+$/m, '').replace(/<!--.*?-->/gs, ''));
  const body = list.map((t) => {
    key = t.key;
    return `<article class="topic" id="${key}"><h1>${escHtml(t.title)}</h1><p class="intro">${r.inline(t.intro)}</p>${t.groups.map((g) => `<h2 class="group" id="${key}--${g.id}">${escHtml(g.name)}</h2>${g.entries.map((e) => entryHtml(e, r, `${key}--${e.id}`, ctx)).join('')}`).join('')}`
      + (t.references.length ? `<section class="refs" id="${key}--references"><h2>References</h2><ol>${t.references.map((x) => `<li id="${key}--ref-${x.n}">${r.inline(x.text)}</li>`).join('')}</ol></section>` : '') + '</article>';
  }).join('');
  const entries = list.reduce((a, t) => a + t.entries.length, 0);
  const cover = pathToFileURL(join(ROOT, 'assets/08-movement-physics-collision/coyote-time.svg')).href;
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Game Development &amp; Design Glossary</title><style>${css}</style><body>`
    + `<div class="cover"><h1>Game Development &amp; Design Glossary</h1><p>${entries} illustrated concepts across ${list.length} topics, for 2D and 3D games in any engine. Written for beginners and for AI coding agents.</p><img alt="" src="${cover}"></div>`
    + `<div class="index" id="index"><h1>Master Index</h1>${indexHtml}</div>${body}</body></html>`;
  return { html, stats: { topics: list.length, entries, flows: (body.match(/<figure class="flow">/g) ?? []).length, images: (body.match(/<img /g) ?? []).length } };
}
