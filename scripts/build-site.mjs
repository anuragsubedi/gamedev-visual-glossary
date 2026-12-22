// Generates the static website in docs/ (served by GitHub Pages) from the same Markdown as everything else.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ROOT, join, read, topics, stripFences } from './lib/repo.mjs';
import { renderer, renderMermaid, entryHtml, escHtml } from './lib/render.mjs';
import { launch } from './lib/chrome.mjs';
import { sourceHash } from './lib/hash.mjs';

const REPO = 'https://github.com/anuragsubedi/gamedev-visual-glossary';
const RAW = 'https://raw.githubusercontent.com/anuragsubedi/gamedev-visual-glossary/main';
const SITE = 'https://anuragsubedi.github.io/gamedev-visual-glossary';
const NAME = 'Game Development & Design Glossary';
const OUT = join(ROOT, 'docs');
const all = topics();
const total = all.reduce((a, t) => a + t.entries.length, 0);
const byFile = new Map(all.map((t) => [t.file, t]));
const page = (t) => `${t.key.slice(3)}.html`;
const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');

const symptoms = [...read('INDEX.md').match(/## Find by symptom\n([\s\S]*?)\n## /)[1].matchAll(/^\| (.+?) \| (.+) \|$/gm)].map((m) => [m[1], m[2]]).filter(([a]) => !/^(-|What you notice)/.test(a));
const mood = new Map(); // entry url -> symptom words, so searching "floaty" finds the fix
for (const [what, where] of symptoms) for (const [, f, id] of where.matchAll(/topics\/([\w-]+\.md)#([\w-]+)/g)) mood.set(`${f}#${id}`, `${mood.get(`${f}#${id}`) ?? ''} ${what}`);

const browser = await launch();
try {
  const diagrams = await renderMermaid(browser, all);
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
  cpSync(join(ROOT, 'site'), OUT, { recursive: true });

  const link = (href) => {
    if (/^https?:|^#/.test(href)) return href;
    const [p, hash] = href.split('#'), t = byFile.get(p.split('/').pop());
    return t ? page(t) + (hash ? `#${hash}` : '') : `${REPO}/blob/main/${p.replace(/^(\.\.\/)+/, '')}`;
  };
  const r = renderer({ diagrams, link, image: (p) => p, citeHref: (n) => `#ref-${n}`, headingId: (id) => id });

  const nav = (cur) => `<nav class="side" aria-label="Topics"><ul><li><a href="index.html"${cur ? '' : ' aria-current="page"'}>Home</a></li>${all.map((t) =>
    `<li><a href="${page(t)}"${t === cur ? ' aria-current="page"' : ''}>${escHtml(t.title)}</a>${t === cur ? `<ul>${t.entries.map((e) => `<li><a href="#${e.id}">${r.inline(e.name)}</a></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></nav>`;
  const shell = ({ title, desc, path, cur, main, tail = '' }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escHtml(title)}</title><meta name="description" content="${escHtml(desc)}">
<meta property="og:title" content="${escHtml(title)}"><meta property="og:description" content="${escHtml(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${path}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon.svg"><link rel="preload" href="fonts/atkinson.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css"></head>
<body data-root=""><a class="skip" href="#main">Skip to content</a>
<header class="bar"><button class="menu" type="button" aria-expanded="false">Menu</button><a class="brand" href="index.html"><span class="long">${escHtml(NAME)}</span><span class="short">Glossary</span></a>
<div class="search" role="search"><label class="sr" for="q">Search ${total} concepts</label><input id="q" type="text" inputmode="search" placeholder="Search, e.g. floaty" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="hits" aria-autocomplete="list"><ul class="hits" id="hits" role="listbox" aria-label="Search results" hidden></ul><span class="sr" id="hit-count" aria-live="polite"></span></div></header>
<div class="shell">${nav(cur)}<main id="main">${main}
<footer>Generated from the Markdown in the <a href="${REPO}">GitHub repository</a>, with <a href="${REPO}/blob/main/assets/CREDITS.md">image credits</a>. Also available as a <a href="${REPO}/blob/main/glossary.pdf">PDF</a>.</footer></main></div>
<dialog class="big" aria-label="Enlarged diagram"><form method="dialog"><button>Close</button></form><div class="big-in"></div></dialog>
<script src="search-data.js"></script><script src="app.js"></script>${tail}</body></html>\n`;

  // Diagrams become buttons that open a larger view; specs gain a copy button.
  // Wide flow diagrams scroll sideways inside their panel on phones instead of shrinking past legibility.
  const enhance = (html) => html
    .replace(/<svg ([^>]*?)style="max-width:\s*([\d.]+)px;/g, (_, a, w) => `<svg ${a}style="min-width:${Math.round(w * 0.72 + 32)}px;max-width:${Math.round(+w + 32)}px;`)
    .replace(/<figure class="(pic|flow|pic example)">([\s\S]*?)(<figcaption>[\s\S]*?<\/figcaption>)?<\/figure>/g, (_, k, x, cap = '') => `<figure class="${k}"><button class="zoom" type="button" title="Enlarge picture">${x}</button>${cap}</figure>`)
    .replace(/<div class="spec"><h3>Agent Spec<\/h3>/g, '<div class="spec"><div class="spec-top"><h3>Agent Spec</h3><button class="copy" type="button">Copy spec</button></div>');

  all.forEach((t, i) => {
    const body = t.entries.map((e) => entryHtml(e, r, e.id, `<a class="anchor" href="#${e.id}" aria-label="Link to ${escHtml(e.name)}">#</a>`)).join('\n');
    const refs = t.references.length ? `<section class="refs" id="references"><h2>References</h2><ol>${t.references.map((x) => `<li id="ref-${x.n}">${r.inline(x.text)}</li>`).join('')}</ol></section>` : '';
    const nx = all[i + 1], pv = all[i - 1];
    writeFileSync(join(OUT, page(t)), shell({ title: `${t.title} | ${NAME}`, desc: plain(t.intro).split(/(?<=\.) /)[0], path: page(t), cur: t,
      main: `<article class="topic"><h1>${escHtml(t.title)}</h1><p class="intro">${r.inline(t.intro)}</p><p><a href="${RAW}/topics/${t.file}">Raw Markdown for AI agents</a></p>${enhance(body)}${refs}<nav class="next" aria-label="Next topics">${pv ? `<a href="${page(pv)}">Previous: ${escHtml(pv.title)}</a>` : '<span></span>'}${nx ? `<a href="${page(nx)}">Next: ${escHtml(nx.title)}</a>` : ''}</nav></article>` }));
  });

  const shots = { '01': 'palettes-and-dithering', '02': 'screen-shake', '03': 'diegetic-ui', '08': 'coyote-time' }; // preferred covers; otherwise the first picture
  const cover = (t) => { const pics = [...t.md.matchAll(/\]\(\.\.\/(assets\/\S+?\.svg)\)/g)].map((m) => m[1]); return pics.find((p) => p.includes(shots[t.num] ?? '\u0000')) ?? pics[0]; };
  const tick = (n, label) => `<label><input type="checkbox" name="${n}" checked>${label}</label>`;
  writeFileSync(join(OUT, 'index.html'), shell({ title: NAME, desc: `${total} illustrated game development and design concepts, explained for beginners and specified for AI coding agents.`, path: '',
    main: `<div class="home"><h1>${escHtml(NAME)}</h1><p class="lede">${total} concepts, each with a plain explanation, a picture, and exact numbers you or your AI agent can build from. For 2D and 3D, in any engine.</p>
<section class="play" aria-label="Playable jump comparison"><canvas role="img" aria-label="Two characters jump together. The left uses a plain jump. The right uses techniques from this glossary."></canvas><div class="play-ui"><button class="jump" type="button">Jump</button>${tick('gravity', 'Faster fall')}${tick('stretch', 'Squash and stretch')}${tick('dust', 'Dust')}${tick('shake', 'Shake')}${tick('buffer', 'Jump buffer')}
<p>Tap or hold. Both have the same launch speed. How it works: <a href="movement-physics-collision.html#asymmetric-gravity">gravity</a>, <a href="game-feel-juice.html#squash-and-stretch">stretch</a>, <a href="game-feel-juice.html#screen-shake">shake</a>, <a href="movement-physics-collision.html#jump-buffering">buffering</a>.</p></div></section>
<h2>What feels wrong?</h2><p>Start from the problem and jump to the ideas that fix it.</p><dl class="symptoms">${symptoms.map(([a, b]) => `<div><dt>${r.inline(a)}</dt><dd>${r.inline(b)}</dd></div>`).join('')}</dl>
<h2>All topics</h2><ul class="shelf">${all.map((t) => `<li><a href="${page(t)}"><img src="${cover(t)}" alt="" loading="lazy" width="640" height="320"><b>${escHtml(t.title)}</b><span>${t.entries.length} concepts</span></a></li>`).join('')}</ul>
<h2>Using this with an AI agent</h2><p class="prose">Point your agent at <a href="${REPO}/blob/main/INDEX.md">INDEX.md</a>. It lists every concept in one line, so the agent can load only the entry it needs. Setup steps are in the <a href="${REPO}#use-it-as-an-ai-agent-skill">README</a>.</p></div>`,
    tail: '<script src="play.js"></script>' }));

  const search = all.flatMap((t) => t.entries.map((e) => ({ n: e.name, s: plain(e.summary), t: t.title, u: `${page(t)}#${e.id}`,
    k: `${mood.get(`${t.file}#${e.id}`) ?? ''} ${[...new Set((stripFences(e.body).match(/`[a-z][a-z_]+/gi) ?? []).map((x) => x.slice(1)))].slice(0, 8).join(' ')} ${plain(stripFences(e.body)).match(/(?:also called|also known as|shortened to|or|called) ([A-Za-z-]+(?: [a-z-]+)?)/gi)?.slice(0, 5).join(' ') ?? ''}`.trim() })));
  writeFileSync(join(OUT, 'search-data.js'), `window.GLOSSARY=${JSON.stringify(search)};\n`);
  writeFileSync(join(OUT, 'llms.txt'), `# ${NAME}\n\n> ${total} engine-agnostic game development and design concepts with concrete parameters, formulas and pitfalls. Read the index first, then only the topic file you need.\n\n- [Master index](${RAW}/INDEX.md): one line per concept, plus lookup by symptom\n\n## Topics\n\n${all.map((t) => `- [${t.title}](${RAW}/topics/${t.file}): ${t.entries.map((e) => e.name).join('; ')}`).join('\n')}\n`);
  writeFileSync(join(OUT, '.nojekyll'), '');

  // Link-preview image
  const p = await browser.newPage();
  await p.setViewport({ width: 1200, height: 630 });
  const file = join(OUT, 'og.html');
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="style.css"><body style="background:#0f1522;color:#f3f6fb;width:1200px;height:630px;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:40px;padding:60px"><div><h1 style="font-size:66px;line-height:1.02;letter-spacing:-.03em">${escHtml(NAME)}</h1><p style="font-size:29px;line-height:1.35;color:#b7c3d8">${total} illustrated concepts for people and AI agents</p></div><img src="${cover(byFile.get('08-movement-physics-collision.md'))}" style="width:100%;border:2px solid #4a5b7a;border-radius:18px">`);
  await p.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(OUT, 'og.png') });
  rmSync(file);
  writeFileSync(join(OUT, '.source-hash'), sourceHash() + '\n');
  console.log(`docs/: ${all.length + 1} pages, ${total} entries, ${diagrams.size} flow diagrams`);
} finally { await browser.close(); }
